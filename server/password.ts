import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const scryptCost = 16384;
const scryptBlockSize = 8;
const scryptParallelization = 1;

function derivePassword(
  password: string,
  salt: string,
  length: number,
  cost = scryptCost,
  blockSize = scryptBlockSize,
  parallelization = scryptParallelization,
) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      length,
      { N: cost, r: blockSize, p: parallelization, maxmem: 128 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) reject(error);
        else resolve(derivedKey);
      },
    );
  });
}

export function validateAdminPassword(password: string, email: string) {
  if (password.length < 12) return "Password must be at least 12 characters.";
  if (password.length > 128) return "Password must be 128 characters or fewer.";
  if (password === email || password.toLowerCase() === email.toLowerCase()) return "Password must not match the administrator email.";
  return null;
}

export async function hashAdminPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const hash = await derivePassword(password, salt, 64);
  return `scrypt$${scryptCost}$${scryptBlockSize}$${scryptParallelization}$${salt}$${hash.toString("base64url")}`;
}

export async function verifyAdminPassword(password: string, storedHash: string) {
  const legacyParts = storedHash.split("$");
  if (legacyParts.length === 3 && legacyParts[0] === "scrypt") {
    const [, legacySalt, legacyEncodedHash] = legacyParts;
    if (!legacySalt || !legacyEncodedHash) return false;
    try {
      const expected = Buffer.from(legacyEncodedHash, "base64url");
      const actual = await derivePassword(password, legacySalt, expected.length);
      return expected.length > 0 && timingSafeEqual(actual, expected);
    } catch {
      return false;
    }
  }
  const [algorithm, costText, blockText, parallelText, salt, encodedHash, extra] =
    storedHash.split("$");
  if (
    algorithm !== "scrypt"
    || !costText
    || !blockText
    || !parallelText
    || !salt
    || !encodedHash
    || extra !== undefined
  ) return false;
  const cost = Number(costText);
  const blockSize = Number(blockText);
  const parallelization = Number(parallelText);
  if (
    !Number.isInteger(cost)
    || cost < 16384
    || cost > 65536
    || !Number.isInteger(blockSize)
    || blockSize !== 8
    || !Number.isInteger(parallelization)
    || parallelization !== 1
  ) return false;
  try {
    const expected = Buffer.from(encodedHash, "base64url");
    const actual = await derivePassword(password, salt, expected.length, cost, blockSize, parallelization);
    return expected.length > 0 && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
