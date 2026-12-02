import "dotenv/config";
import { Pool } from "pg";
import { pathToFileURL } from "node:url";
import { hashAdminPassword, validateAdminPassword } from "../server/password";

type ProductionResetOptions = {
  dbPushTarget?: string;
  confirmProduction?: string;
  nodeEnv?: string;
};

export function validateProductionResetConfirmation(
  options: ProductionResetOptions,
) {
  if (options.nodeEnv !== "production") return null;
  if (
    options.dbPushTarget === "production"
    && options.confirmProduction === "YES"
  ) return null;
  return "Production resets require NODE_ENV=production, DB_PUSH_TARGET=production, and DB_PUSH_CONFIRM_PRODUCTION=YES.";
}

export function validateResetPassword(password: string, email: string) {
  return validateAdminPassword(password, email);
}

function readHiddenLine(prompt: string) {
  return new Promise<string>((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("Run this script from an interactive terminal."));
      return;
    }
    process.stdout.write(prompt);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === "\r" || character === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off("data", onData);
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (character === "\u0003") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.off("data", onData);
          process.stdout.write("\n");
          reject(new Error("Password reset cancelled."));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else if (character >= " ") {
          value += character;
        }
      }
    };
    process.stdin.on("data", onData);
  });
}

async function main() {
  if (process.argv.includes("--help")) {
    console.log([
      "Usage: npx tsx scripts/reset-admin-password.ts",
      "",
      "Prompts for the administrator email and a new password.",
      "The password is never accepted as a command-line argument.",
      "Production requires:",
      "  DB_PUSH_TARGET=production",
      "  DB_PUSH_CONFIRM_PRODUCTION=YES",
      "  NODE_ENV=production",
    ].join("\n"));
    return;
  }

  const productionError = validateProductionResetConfirmation({
    dbPushTarget: process.env.DB_PUSH_TARGET,
    confirmProduction: process.env.DB_PUSH_CONFIRM_PRODUCTION,
    nodeEnv: process.env.NODE_ENV,
  });
  if (productionError) throw new Error(productionError);

  const email = process.env.CMS_ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw new Error("CMS_ADMIN_EMAIL is required.");
  const confirmation = await readHiddenLine(
    `Type YES to reset the password for ${email}: `,
  );
  if (confirmation !== "YES") throw new Error("Password reset cancelled.");

  const password = await readHiddenLine("New password: ");
  const confirmationPassword = await readHiddenLine("Confirm new password: ");
  if (password !== confirmationPassword) throw new Error("Passwords do not match.");
  const passwordError = validateResetPassword(password, email);
  if (passwordError) throw new Error(passwordError);

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required.");

  const pool = new Pool({ connectionString });
  try {
    const passwordHash = await hashAdminPassword(password);
    const updated = await pool.query(
      `INSERT INTO public.cms_admins
         (email, password_hash, session_version, password_changed_at)
       VALUES ($1, $2, 1, NOW())
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           session_version = public.cms_admins.session_version + 1,
           password_changed_at = NOW()
       RETURNING email`,
      [email, passwordHash],
    );
    if (!updated.rows[0]) throw new Error("Password reset did not update the administrator.");
    console.log(`Administrator password updated for ${email}. All existing sessions are invalid.`);
  } finally {
    await pool.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Password reset failed.");
    process.exitCode = 1;
  });
}
