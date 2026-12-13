require('dotenv').config();
const readline = require('node:readline/promises');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const isStrongPassword = require('../utils/isStrongPassword');
const generateStrongPassword = require('../utils/generateStrongPassword');

const safeError = (message) => Object.assign(new Error(message), { safeToDisplay: true });

const ask = async (question) => {
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await prompt.question(question)).trim();
  } finally {
    prompt.close();
  }
};

const askHidden = (question) => new Promise((resolve, reject) => {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    reject(safeError('Run this command directly in a terminal so the password can be entered without echo.'));
    return;
  }

  let value = '';
  let settled = false;
  const cleanup = () => {
    input.removeListener('data', onData);
    input.setRawMode(false);
    input.pause();
    process.stdout.write('\n');
  };
  const finish = (error) => {
    if (settled) return;
    settled = true;
    cleanup();
    if (error) reject(error);
    else resolve(value);
  };
  const onData = (chunk) => {
    for (const character of chunk) {
      if (character === '\u0003' || character === '\u0004') {
        finish(safeError('Password reset cancelled.'));
        return;
      }
      if (character === '\r' || character === '\n') {
        finish();
        return;
      }
      if (character === '\u0008' || character === '\u007f') {
        value = value.slice(0, -1);
      } else if (character >= ' ') {
        value += character;
      }
    }
  };

  process.stdout.write(question);
  input.setEncoding('utf8');
  input.setRawMode(true);
  input.resume();
  input.on('data', onData);
});

async function resetSuperadminPassword() {
  await connectDB();
  try {
    const args = process.argv.slice(2);
    const generatePassword = args.includes('--generate');
    const emailIndex = args.indexOf('--email');
    const emailArg = generatePassword && emailIndex >= 0 ? args[emailIndex + 1] : '';
    if (generatePassword && (!emailArg || emailArg.startsWith('--') || !args.includes('--confirm-reset'))) {
      throw safeError('Generated reset requires --email <superadmin-email> and --confirm-reset.');
    }
    const email = (generatePassword ? emailArg : await ask('Superadmin email: ')).trim().toLowerCase();

    const user = await User.findOne({ email, role: 'superadmin' }).select('_id email isActive');
    if (!user) throw safeError('No superadmin account was found for that email.');
    if (!user.isActive) throw safeError('That superadmin account is inactive; activate it before resetting its password.');

    let password;
    if (generatePassword) {
      password = generateStrongPassword();
    } else {
      const confirmation = await ask(`Type RESET to change the password for ${user.email}: `);
      if (confirmation !== 'RESET') throw safeError('Password reset cancelled.');
      password = await askHidden('New password (input hidden): ');
      const confirmPassword = await askHidden('Confirm new password (input hidden): ');
      if (password !== confirmPassword) throw safeError('The passwords do not match.');
    }
    if (!isStrongPassword(password)) {
      throw safeError('Use at least 12 characters, no more than 72 UTF-8 bytes, and at least 3 character types (lowercase, uppercase, number, symbol).');
    }

    const account = await User.findById(user._id).select('+password');
    if (!account || account.role !== 'superadmin' || !account.isActive) {
      throw safeError('The selected superadmin account changed or became inactive; no password was updated.');
    }
    account.password = password;
    account.tokenVersion = (account.tokenVersion || 0) + 1;
    await account.save();
    if (generatePassword) console.log(`Generated one-time superadmin password: ${password}`);
    console.log('Superadmin password reset. Restart the backend to close existing live socket sessions, then sign in with the new password.');
  } finally {
    await mongoose.disconnect();
  }
}

resetSuperadminPassword().catch((error) => {
  console.error(error.safeToDisplay ? error.message : 'Password reset failed. Check the backend database connection and try again.');
  process.exitCode = 1;
});
