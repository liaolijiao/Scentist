const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { jwtSecret, tokenTtl } = require('../config');

function hashSecret(plain) {
  return bcrypt.hashSync(plain, 10);
}

function checkSecret(plain, hash) {
  return bcrypt.compareSync(plain, hash);
}

function issueToken(payload) {
  return jwt.sign(payload, jwtSecret, { expiresIn: tokenTtl });
}

function parseToken(token) {
  return jwt.verify(token, jwtSecret);
}

function memberToken(member) {
  return issueToken({ sub: member.id, role: 'member', name: member.username });
}

function studioToken(operator) {
  return issueToken({ sub: operator.id, role: 'studio', name: operator.username });
}

module.exports = {
  hashSecret,
  checkSecret,
  parseToken,
  memberToken,
  studioToken
};
