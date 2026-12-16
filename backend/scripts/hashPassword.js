import bcrypt from 'bcryptjs';
import readline from 'node:readline';
import { MAX_BCRYPT_PASSWORD_BYTES, MIN_NEW_PASSWORD_LENGTH } from '../src/validators/authValidators.js';

const BCRYPT_COST = 12;

// Hidden input
function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (text) => {
      if (text.includes(question)) rl.output.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

// Checks
function findPasswordProblem(password, confirmation) {
  if (password !== confirmation) return 'The two passwords do not match.';
  if (password.length < MIN_NEW_PASSWORD_LENGTH) return `Use at least ${MIN_NEW_PASSWORD_LENGTH} characters.`;
  if (Buffer.byteLength(password, 'utf8') > MAX_BCRYPT_PASSWORD_BYTES) return `Use at most ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`;
  return null;
}

// Main
async function main() {
  if (!process.stdin.isTTY) {
    process.stderr.write('Run this in an interactive terminal: npm run hash-password\n');
    process.exit(1);
  }
  const password = await askHidden('Admin password (hidden): ');
  const confirmation = await askHidden('Type it again: ');
  const problem = findPasswordProblem(password, confirmation);
  if (problem) {
    process.stderr.write(`${problem}\n`);
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, BCRYPT_COST);
  process.stdout.write(`\nADMIN_PASSWORD_HASH:\n${hash}\n\n`);
}

main();
