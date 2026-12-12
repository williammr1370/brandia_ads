import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import bcrypt from "bcryptjs";

const terminal = readline.createInterface({ input, output });
const password = await terminal.question("Contraseña a convertir en hash: ");
terminal.close();
if (password.length < 12) {
  console.error("Usa al menos 12 caracteres.");
  process.exit(1);
}
console.log("\nPASSWORD_HASH=");
console.log(await bcrypt.hash(password, 12));
