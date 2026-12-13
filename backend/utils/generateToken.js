const jwt = require('jsonwebtoken');
const getJwtSecret = require('./getJwtSecret');

// Sign a 7 day JWT for a user id and session version
module.exports = (id, tokenVersion = 0) =>
  jwt.sign({ id, tokenVersion }, getJwtSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
