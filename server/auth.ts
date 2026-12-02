import { createHash, createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Express, Request } from "express";
import { rateLimit } from "express-rate-limit";
import type { Pool } from "pg";
import * as z from "zod";
import { getConfiguredAdminPath } from "./admin-path";
import { hashAdminPassword, validateAdminPassword, verifyAdminPassword } from "./password";

export { getConfiguredAdminPath } from "./admin-path";

const scryptAsync = promisify(scrypt);
const cookieName = "crevora_admin_session";
const tokenLifetimeSeconds = 60 * 60 * 8;
const passwordSalt = "crevora-admin-password-v1";

type AdminClaims = {
  sub: string;
  email: string;
  iat: number;
  exp: number;
  version: number;
  iss: "crevora-admin";
  aud: "crevora-cms";
};

type AdminRecord = {
  password_hash: string | null;
  session_version: number;
};

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(200),
});

const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12).max(128),
});

export function registerAuthRoutes(app: Express, pool: Pool) {
  const loginLimiter = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Login sementara tidak tersedia. Silakan coba lagi nanti." },
  });
  const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Password recovery is temporarily unavailable. Try again later." },
  });

  app.post("/api/auth/login", loginLimiter, async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Enter a valid email address and password." });
      return;
    }

    const email = getAdminEmail();
    const jwtSecret = process.env["SESSION_SECRET"];
    if (!email || !jwtSecret) {
      response.status(503).json({ error: "Admin login is not configured yet." });
      return;
    }

    const configuredPassword = getAdminPassword();
    const record = await getAdminRecord(pool, email);
    let passwordHash = record?.password_hash ?? null;
    let sessionVersion = record?.session_version ?? 0;

    if (passwordHash) {
      if (!(await verifyAdminPassword(parsed.data.password, passwordHash))) {
        response.status(401).json({ error: "Email or password is incorrect." });
        return;
      }
    } else {
      if (
        !configuredPassword ||
        !(await verifyLegacyPassword(parsed.data.password, configuredPassword))
      ) {
        response.status(401).json({ error: "Email or password is incorrect." });
        return;
      }
      passwordHash = await hashAdminPassword(configuredPassword);
      if (record) {
        const migrated = await pool.query<AdminRecord>(
          `UPDATE public.cms_admins
           SET password_hash = $2
           WHERE email = $1 AND password_hash IS NULL
           RETURNING password_hash, session_version`,
          [email, passwordHash],
        );
        if (migrated.rows[0]) {
          passwordHash = migrated.rows[0].password_hash;
          sessionVersion = Number(migrated.rows[0].session_version);
        } else {
          const current = await getAdminRecord(pool, email);
          if (
            !current?.password_hash ||
            !(await verifyAdminPassword(parsed.data.password, current.password_hash))
          ) {
            response.status(401).json({ error: "Email or password is incorrect." });
            return;
          }
          passwordHash = current.password_hash;
          sessionVersion = Number(current.session_version);
        }
      } else {
        const created = await pool.query<AdminRecord>(
          `INSERT INTO public.cms_admins (email, password_hash)
           VALUES ($1, $2)
           ON CONFLICT (email) DO NOTHING
           RETURNING password_hash, session_version`,
          [email, passwordHash],
        );
        const current = created.rows[0] ?? (await getAdminRecord(pool, email));
        if (
          !current?.password_hash ||
          !(await verifyAdminPassword(parsed.data.password, current.password_hash))
        ) {
          response.status(401).json({ error: "Email or password is incorrect." });
          return;
        }
        passwordHash = current.password_hash;
        sessionVersion = Number(current.session_version);
      }
    }

    const now = Math.floor(Date.now() / 1000);
    const token = signToken(
      {
        sub: email,
        email,
        iat: now,
        exp: now + tokenLifetimeSeconds,
        version: sessionVersion,
        iss: "crevora-admin",
        aud: "crevora-cms",
      },
      jwtSecret,
    );
    response.cookie(cookieName, token, {
      ...cookieOptions(),
      maxAge: tokenLifetimeSeconds * 1000,
    });
    response.json({ authenticated: true, email, adminPath: getConfiguredAdminPath() });
  });

  app.get("/api/auth/session", async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    const session = await getAdminSessionForStore(request, pool);
    if (!session) {
      response.json({ authenticated: false, adminPath: getConfiguredAdminPath() });
      return;
    }
    response.json({
      authenticated: true,
      email: session.email,
      adminPath: getConfiguredAdminPath(),
    });
  });

  app.post("/api/auth/logout", (_request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.clearCookie(cookieName, cookieOptions());
    response.json({ authenticated: false });
  });

  app.post("/api/cms/admin/password", passwordResetLimiter, async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    const parsed = passwordChangeSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Use a new password with at least 12 characters." });
      return;
    }
    const session = await getAdminSessionForStore(request, pool);
    if (!session) {
      response.status(401).json({ error: "Sign in to change your password." });
      return;
    }

    const record = await getAdminRecord(pool, session.email);
    const configuredPassword = getAdminPassword();
    const currentPasswordMatches = record?.password_hash
      ? await verifyAdminPassword(parsed.data.currentPassword, record.password_hash)
      : Boolean(
          configuredPassword &&
          (await verifyLegacyPassword(parsed.data.currentPassword, configuredPassword)),
        );
    const passwordEmail = getAdminEmail();
    const passwordValidation = passwordEmail
      ? validateAdminPassword(parsed.data.newPassword, passwordEmail)
      : "Enter a valid administrator password.";
    if (
      passwordValidation
      || !currentPasswordMatches
      || parsed.data.currentPassword === parsed.data.newPassword
    ) {
      response
        .status(400)
        .json({ error: passwordValidation || "The current password is incorrect or the new password is unchanged." });
      return;
    }

    const passwordHash = await hashAdminPassword(parsed.data.newPassword);
    const updated = await pool.query(
      `UPDATE public.cms_admins
       SET password_hash = $2, session_version = session_version + 1,
           password_changed_at = NOW()
       WHERE email = $1
       RETURNING email`,
      [session.email, passwordHash],
    );
    if (!updated.rows[0]) {
      response.status(401).json({ error: "Sign in to change your password." });
      return;
    }
    const updatedRecord = await getAdminRecord(pool, session.email);
    const sessionVersion = updatedRecord?.session_version ?? session.version + 1;
    const now = Math.floor(Date.now() / 1000);
    const jwtSecret = process.env["SESSION_SECRET"];
    if (!jwtSecret) {
      response.clearCookie(cookieName, cookieOptions());
      response.status(503).json({ error: "The session configuration changed. Sign in again." });
      return;
    }
    const token = signToken(
      {
        sub: session.email,
        email: session.email,
        iat: now,
        exp: now + tokenLifetimeSeconds,
        version: sessionVersion,
        iss: "crevora-admin",
        aud: "crevora-cms",
      },
      jwtSecret,
    );
    response.cookie(cookieName, token, {
      ...cookieOptions(),
      maxAge: tokenLifetimeSeconds * 1000,
    });
    response.json({ ok: true, email: session.email });
  });

}

export function getAdminSession(request: Request): AdminClaims | null {
  const secret = process.env["SESSION_SECRET"];
  const expectedEmail = getAdminEmail();
  if (!secret || !expectedEmail) return null;

  const token = readCookie(request, cookieName);
  if (!token || token.length > 4096) return null;
  const [encodedHeader, encodedClaims, encodedSignature, extra] = token.split(".");
  if (!encodedHeader || !encodedClaims || !encodedSignature || extra !== undefined) return null;

  try {
    const header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString("utf8")) as {
      alg?: string;
      typ?: string;
    };
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const signedContent = `${encodedHeader}.${encodedClaims}`;
    const expectedSignature = createHmac("sha256", secret).update(signedContent).digest();
    const actualSignature = Buffer.from(encodedSignature, "base64url");
    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return null;
    }

    const claims = JSON.parse(
      Buffer.from(encodedClaims, "base64url").toString("utf8"),
    ) as AdminClaims;
    const now = Math.floor(Date.now() / 1000);
    if (
      claims.iss !== "crevora-admin" ||
      claims.aud !== "crevora-cms" ||
      claims.sub !== expectedEmail ||
      claims.email !== expectedEmail ||
      !Number.isInteger(claims.exp) ||
      claims.exp <= now ||
      !Number.isInteger(claims.iat) ||
      claims.iat > now ||
      !Number.isInteger(claims.version) ||
      claims.version < 0
    ) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

export async function getAdminSessionForStore(request: Request, pool: Pool) {
  const session = getAdminSession(request);
  if (!session) return null;
  try {
    const record = await getAdminRecord(pool, session.email);
    return record && Number(record.session_version) === session.version ? session : null;
  } catch {
    return null;
  }
}

async function getAdminRecord(pool: Pool, email: string) {
  const result = await pool.query<AdminRecord>(
    "SELECT password_hash, session_version FROM public.cms_admins WHERE email = $1",
    [email],
  );
  return result.rows[0] ?? null;
}

async function verifyLegacyPassword(candidate: string, expected: string) {
  const candidateHash = (await scryptAsync(candidate, passwordSalt, 64)) as Buffer;
  const expectedHash = (await scryptAsync(expected, passwordSalt, 64)) as Buffer;
  return timingSafeEqual(candidateHash, expectedHash);
}

function constantTimeStringEqual(candidate: string, expected: string) {
  const candidateHash = createHash("sha256").update(candidate).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

function getAdminEmail() {
  return (
    process.env["CMS_ADMIN_EMAIL"]?.trim() || process.env["ADMIN_EMAIL"]?.trim()
  )?.toLowerCase();
}

function getAdminPassword() {
  return process.env["CMS_ADMIN_PASSWORD"] || process.env["ADMIN_PASSWORD"];
}

function signToken(claims: AdminClaims, secret: string) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const signedContent = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(signedContent).digest("base64url");
  return `${signedContent}.${signature}`;
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env["NODE_ENV"] === "production",
    sameSite: "strict" as const,
    path: "/",
  };
}

function readCookie(request: Request, name: string) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(cookie.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}
