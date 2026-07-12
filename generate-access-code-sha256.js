/**
 * generate-access-code-sha256.js
 *
 * Use this version if your /api/portal/auth route verifies codes using
 * SHA-256 (crypto.createHash('sha256')) instead of bcrypt.
 *
 * USAGE:
 *   node generate-access-code-sha256.js
 *
 * No extra dependencies needed — uses Node's built-in "crypto" module.
 */

const crypto = require("crypto");

const CHARSET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomBlock(length) {
  let block = "";
  for (let i = 0; i < length; i++) {
    const idx = crypto.randomInt(0, CHARSET.length);
    block += CHARSET[idx];
  }
  return block;
}

function generateCode() {
  return `${randomBlock(4)}-${randomBlock(4)}`;
}

function sha256(input) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function main() {
  const code = generateCode();
  const hash = sha256(code);

  console.log("\n=== NEW CLIENT ACCESS CODE (SHA-256) ===");
  console.log("Give this CODE to the client:      ", code);
  console.log("Paste this HASH into Supabase:      ", hash);
  console.log("\nSupabase column: clients.access_code_hash");
  console.log("==========================================\n");
}

main();
