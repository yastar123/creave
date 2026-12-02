import { createHmac } from "node:crypto";
import express, { type Request } from "express";
import { createServer, type Server } from "node:http";
import type { Pool } from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAdminSession, getConfiguredAdminPath, registerAuthRoutes } from "../../server/auth";
import { validateResetPassword, validateProductionResetConfirmation } from "../../scripts/reset-admin-password";

const originalAdminEmail = process.env["CMS_ADMIN_EMAIL"];
const originalLoginAdminEmail = process.env["ADMIN_EMAIL"];
const originalSessionSecret = process.env["SESSION_SECRET"];
const originalAdminPath = process.env["ADMIN_PATH"];
const sessionSecret = "test-only-session-secret-with-enough-entropy";

function makeToken(
  claimOverrides: Partial<{
    sub: string;
    email: string;
    iat: number;
    exp: number;
    iss: string;
    aud: string;
  }> = {},
) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: "admin@example.com",
      email: "admin@example.com",
      iat: now,
      exp: now + 300,
      version: 0,
      iss: "crevora-admin",
      aud: "crevora-cms",
      ...claimOverrides,
    }),
  ).toString("base64url");
  const signed = `${header}.${payload}`;
  const signature = createHmac("sha256", sessionSecret).update(signed).digest("base64url");
  return `${signed}.${signature}`;
}

class MemoryAuthPool {
  private readonly records = new Map<
    string,
    { password_hash: string | null; session_version: number }
  >();

  async query(sql: string, values: unknown[] = []) {
    const statement = sql.replace(/\s+/g, " ").trim().toLowerCase();
    const email = String(values[0] ?? "");
    const record = this.records.get(email);

    if (statement.startsWith("select password_hash")) {
      return { rows: record ? [{ ...record }] : [] };
    }

    if (statement.includes("on conflict (email) do nothing")) {
      if (!record) {
        this.records.set(email, { password_hash: String(values[1]), session_version: 0 });
        return { rows: [{ ...this.records.get(email)! }] };
      }
      return { rows: [] };
    }

    if (
      statement.startsWith("update public.cms_admins") &&
      statement.includes("password_hash is null")
    ) {
      if (record?.password_hash === null) {
        record.password_hash = String(values[1]);
        return { rows: [{ ...record }] };
      }
      return { rows: [] };
    }

    if (
      statement.startsWith("update public.cms_admins") &&
      statement.includes("session_version = session_version + 1")
    ) {
      if (!record) return { rows: [] };
      record.password_hash = String(values[1]);
      record.session_version += 1;
      return { rows: [{ email }] };
    }

    if (
      statement.startsWith("insert into public.cms_admins") &&
      (statement.includes("session_version)") || statement.includes("session_version,"))
    ) {
      const currentVersion = record?.session_version ?? 0;
      this.records.set(email, {
        password_hash: String(values[1]),
        session_version: record ? currentVersion + 1 : 1,
      });
      return { rows: [] };
    }

    throw new Error(`Unexpected auth query: ${statement}`);
  }
}

function requestWithCookie(cookie: string): Request {
  return { headers: { cookie } } as Request;
}

describe("CMS admin JWT sessions", () => {
  beforeEach(() => {
    process.env["CMS_ADMIN_EMAIL"] = "admin@example.com";
    delete process.env["ADMIN_EMAIL"];
    process.env["SESSION_SECRET"] = sessionSecret;
    delete process.env["ADMIN_PATH"];
  });

  afterEach(() => {
    if (originalAdminEmail === undefined) delete process.env["CMS_ADMIN_EMAIL"];
    else process.env["CMS_ADMIN_EMAIL"] = originalAdminEmail;
    if (originalLoginAdminEmail === undefined) delete process.env["ADMIN_EMAIL"];
    else process.env["ADMIN_EMAIL"] = originalLoginAdminEmail;
    if (originalSessionSecret === undefined) delete process.env["SESSION_SECRET"];
    else process.env["SESSION_SECRET"] = originalSessionSecret;
    if (originalAdminPath === undefined) delete process.env["ADMIN_PATH"];
    else process.env["ADMIN_PATH"] = originalAdminPath;
  });

  it("accepts a valid, signed session for the configured admin", () => {
    const session = getAdminSession(requestWithCookie(`crevora_admin_session=${makeToken()}`));
    expect(session?.email).toBe("admin@example.com");
  });

  it("rejects expired, wrong-admin, and malformed sessions", () => {
    const expired = makeToken({ exp: Math.floor(Date.now() / 1000) - 1 });
    const wrongAdmin = makeToken({ email: "other@example.com", sub: "other@example.com" });
    expect(getAdminSession(requestWithCookie(`crevora_admin_session=${expired}`))).toBeNull();
    expect(getAdminSession(requestWithCookie(`crevora_admin_session=${wrongAdmin}`))).toBeNull();
    expect(getAdminSession(requestWithCookie("crevora_admin_session=%"))).toBeNull();
  });

  it("rejects a token whose signature has been changed", () => {
    const token = makeToken();
    const [header, payload, signature] = token.split(".");
    if (!header || !payload || !signature) throw new Error("Test token was malformed.");
    const changedSignature = `${signature[0] === "a" ? "b" : "a"}${signature.slice(1)}`;
    const altered = `${header}.${payload}.${changedSignature}`;
    expect(getAdminSession(requestWithCookie(`crevora_admin_session=${altered}`))).toBeNull();
  });

  it("uses a configurable non-reserved admin path and rejects route collisions", () => {
    process.env["ADMIN_PATH"] = "/studio-portal";
    expect(getConfiguredAdminPath()).toBe("/studio-portal");
    process.env["ADMIN_PATH"] = "/LOGIN";
    expect(getConfiguredAdminPath()).toBe("/lumberjack");
    process.env["ADMIN_PATH"] = "/login";
    expect(getConfiguredAdminPath()).toBe("/lumberjack");
    process.env["ADMIN_PATH"] = "/api/private";
    expect(getConfiguredAdminPath()).toBe("/lumberjack");
  });
});

describe("CMS admin login API", () => {
  let server: Server;
  let origin: string;
  const originalPassword = process.env["CMS_ADMIN_PASSWORD"];
  const originalLoginPassword = process.env["ADMIN_PASSWORD"];
  let pool: MemoryAuthPool;

  beforeEach(async () => {
    process.env["CMS_ADMIN_EMAIL"] = "admin@example.com";
    process.env["CMS_ADMIN_PASSWORD"] = "test-only-admin-password";
    delete process.env["ADMIN_EMAIL"];
    delete process.env["ADMIN_PASSWORD"];
    process.env["SESSION_SECRET"] = sessionSecret;
    delete process.env["ADMIN_PATH"];
    pool = new MemoryAuthPool();
    const app = express();
    app.use(express.json());
    registerAuthRoutes(app, pool as unknown as Pool);
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Test server did not start.");
    origin = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    if (originalAdminEmail === undefined) delete process.env["CMS_ADMIN_EMAIL"];
    else process.env["CMS_ADMIN_EMAIL"] = originalAdminEmail;
    if (originalLoginAdminEmail === undefined) delete process.env["ADMIN_EMAIL"];
    else process.env["ADMIN_EMAIL"] = originalLoginAdminEmail;
    if (originalSessionSecret === undefined) delete process.env["SESSION_SECRET"];
    else process.env["SESSION_SECRET"] = originalSessionSecret;
    if (originalPassword === undefined) delete process.env["CMS_ADMIN_PASSWORD"];
    else process.env["CMS_ADMIN_PASSWORD"] = originalPassword;
    if (originalLoginPassword === undefined) delete process.env["ADMIN_PASSWORD"];
    else process.env["ADMIN_PASSWORD"] = originalLoginPassword;
    if (originalAdminPath === undefined) delete process.env["ADMIN_PATH"];
    else process.env["ADMIN_PATH"] = originalAdminPath;
  });

  it("issues an HTTP-only JWT cookie for the right credentials and clears it on logout", async () => {
    const wrongLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "wrong-password" }),
    });
    expect(wrongLogin.status).toBe(401);

    const login = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "ADMIN@example.com", password: "test-only-admin-password" }),
    });
    expect(login.status).toBe(200);
    const cookie = login.headers.get("set-cookie");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain("Path=/");

    const session = await fetch(`${origin}/api/auth/session`, {
      headers: { Cookie: cookie?.split(";")[0] ?? "" },
    });
    expect(await session.json()).toEqual({
      authenticated: true,
      email: "admin@example.com",
      adminPath: "/lumberjack",
    });

    const logout = await fetch(`${origin}/api/auth/logout`, { method: "POST" });
    expect(logout.status).toBe(200);
    expect(logout.headers.get("set-cookie")).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });

  it("accepts legacy ADMIN settings when CMS_ADMIN settings are unset", async () => {
    delete process.env["CMS_ADMIN_EMAIL"];
    delete process.env["CMS_ADMIN_PASSWORD"];
    process.env["ADMIN_EMAIL"] = "admin@example.test";
    process.env["ADMIN_PASSWORD"] = "test-only-env-admin-password";

    const login = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@example.test",
        password: "test-only-env-admin-password",
      }),
    });

    expect(login.status).toBe(200);
    expect(await login.json()).toEqual({
      authenticated: true,
      email: "admin@example.test",
      adminPath: "/lumberjack",
    });
  });

  it("prefers CMS_ADMIN credentials when both current and legacy settings exist", async () => {
    process.env["CMS_ADMIN_EMAIL"] = "current@example.test";
    process.env["CMS_ADMIN_PASSWORD"] = "current-admin-password";
    process.env["ADMIN_EMAIL"] = "legacy@example.test";
    process.env["ADMIN_PASSWORD"] = "legacy-admin-password";

    const currentLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "current@example.test",
        password: "current-admin-password",
      }),
    });
    const legacyLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "legacy@example.test",
        password: "legacy-admin-password",
      }),
    });

    expect(currentLogin.status).toBe(200);
    expect(legacyLogin.status).toBe(401);
    expect(await currentLogin.json()).toEqual({
      authenticated: true,
      email: "current@example.test",
      adminPath: "/lumberjack",
    });
  });

  it("rejects requests when the administrator credentials are not configured", async () => {
    delete process.env["CMS_ADMIN_EMAIL"];
    delete process.env["ADMIN_EMAIL"];
    const response = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "some-password" }),
    });
    expect(response.status).toBe(503);
  });

  it("changes passwords and revokes sessions issued with the previous password", async () => {
    const login = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "test-only-admin-password" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
    const change = await fetch(`${origin}/api/cms/admin/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        currentPassword: "test-only-admin-password",
        newPassword: "a-stronger-test-password",
      }),
    });
    expect(change.status).toBe(200);
    expect(change.headers.get("set-cookie")).toContain("crevora_admin_session=");
    expect(change.headers.get("set-cookie")).toContain("HttpOnly");

    const oldSession = await fetch(`${origin}/api/auth/session`, {
      headers: { Cookie: cookie },
    });
    expect(await oldSession.json()).toMatchObject({ authenticated: false });

    const oldPasswordLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "test-only-admin-password" }),
    });
    const newPasswordLogin = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "a-stronger-test-password" }),
    });
    expect(oldPasswordLogin.status).toBe(401);
    expect(newPasswordLogin.status).toBe(200);
  });

  it("rejects password changes that do not meet the minimum length", async () => {
    const login = await fetch(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@example.com", password: "test-only-admin-password" }),
    });
    const cookie = login.headers.get("set-cookie")?.split(";")[0] ?? "";
    const change = await fetch(`${origin}/api/cms/admin/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ currentPassword: "test-only-admin-password", newPassword: "short" }),
    });
    expect(change.status).toBe(400);
  });

  it("rejects password changes without a valid admin session", async () => {
    const change = await fetch(`${origin}/api/cms/admin/password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: "test-only-admin-password",
        newPassword: "a-valid-new-password",
      }),
    });
    expect(change.status).toBe(401);
  });

  it("validates password reset rules and production confirmation", () => {
    expect(validateResetPassword("short", "admin@example.com")).not.toBeNull();
    expect(validateResetPassword("Admin@example.com", "admin@example.com")).not.toBeNull();
    expect(validateResetPassword("a-valid-long-password", "admin@example.com")).toBeNull();
    expect(validateProductionResetConfirmation({
      nodeEnv: "production",
      dbPushTarget: "development",
      confirmProduction: "",
    })).not.toBeNull();
    expect(validateProductionResetConfirmation({
      nodeEnv: "production",
      dbPushTarget: "production",
      confirmProduction: "YES",
    })).toBeNull();
  });
});
