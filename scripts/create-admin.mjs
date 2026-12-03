import { randomBytes, webcrypto } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const username = process.argv[2]?.trim();
if (!username || !/^[a-zA-Z0-9._-]{1,64}$/.test(username)) {
  console.error("Usage: node scripts/create-admin.mjs <username>");
  process.exit(1);
}

const terminal = createInterface({ input: stdin, output: stdout });
const password = await terminal.question("Admin password (minimum 12 characters): ");
terminal.close();
stdout.write("\n");
if (password.length < 12 || password.length > 256) {
  console.error("Password must contain 12 to 256 characters.");
  process.exit(1);
}

const iterations = 210_000;
const salt = randomBytes(16);
const key = await webcrypto.subtle.importKey(
  "raw",
  new TextEncoder().encode(password),
  "PBKDF2",
  false,
  ["deriveBits"],
);
const hash = new Uint8Array(await webcrypto.subtle.deriveBits(
  { name: "PBKDF2", hash: "SHA-256", salt, iterations },
  key,
  256,
));
const quote = (value) => `'${value.replaceAll("'", "''")}'`;
const now = Math.floor(Date.now() / 1000);
console.log(
  `INSERT INTO admins (username, password_hash, password_salt, iterations, created_at) ` +
  `VALUES (${quote(username)}, ${quote(Buffer.from(hash).toString("base64"))}, ` +
  `${quote(salt.toString("base64"))}, ${iterations}, ${now}) ` +
  `ON CONFLICT(username) DO UPDATE SET password_hash=excluded.password_hash, ` +
  `password_salt=excluded.password_salt, iterations=excluded.iterations;`,
);
