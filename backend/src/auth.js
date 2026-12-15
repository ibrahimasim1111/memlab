// Password hashing (scrypt) and HS256 JWT using only node:crypto.
const crypto = require('node:crypto');
const { ApiError } = require('./core');

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const hmac = (data, secret) => crypto.createHmac('sha256', secret).update(data).digest('base64url');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function hashPassword(pw, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
}
const checkPassword = (pw, stored) => same(hashPassword(pw, stored.split(':')[0]), stored);

function sign(sub, secret, seconds = 86400) {
  const data = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub, exp: Math.floor(Date.now() / 1000) + seconds })}`;
  return `${data}.${hmac(data, secret)}`;
}
function verify(token, secret) {
  const [h, p, s, extra] = String(token).split('.');
  if (!s || extra !== undefined || !same(s, hmac(`${h}.${p}`, secret))) throw new ApiError(401, 'UNAUTHORIZED', 'invalid token');
  const claims = JSON.parse(Buffer.from(p, 'base64url'));
  if (claims.exp < Date.now() / 1000) throw new ApiError(401, 'UNAUTHORIZED', 'token expired');
  return claims;
}
module.exports = { hashPassword, checkPassword, sign, verify };
