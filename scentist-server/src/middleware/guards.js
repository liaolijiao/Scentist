const { parseToken } = require('../infra/jwt');
const { sql } = require('../infra/sqlite');

function readBearer(req) {
  const raw = req.headers.authorization || '';
  return raw.startsWith('Bearer ') ? raw.slice(7).trim() : '';
}

function guardMember(req, res, next) {
  const token = readBearer(req);
  if (!token) {
    return res.status(401).json({ ok: false, error: '请先登录' });
  }
  let payload;
  try {
    payload = parseToken(token);
    if (payload.role !== 'member') {
      return res.status(403).json({ ok: false, error: '凭证无效' });
    }
  } catch {
    return res.status(401).json({ ok: false, error: '登录已过期' });
  }

  sql.one('SELECT id, username, frozen, freeze_reason FROM members WHERE id = ?', [payload.sub])
    .then((row) => {
      if (!row) return res.status(401).json({ ok: false, error: '账号不存在' });
      if (row.frozen) {
        return res.status(403).json({
          ok: false,
          success: false,
          code: 'USER_DISABLED',
          error: '账号已冻结',
          message: '账号已被禁用',
          disabled_reason: row.freeze_reason || '请联系香学家客服'
        });
      }
      req.member = { id: row.id, username: row.username };
      next();
    })
    .catch((err) => res.status(500).json({ ok: false, error: err.message }));
}

function guardStudio(req, res, next) {
  const token = readBearer(req);
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Studio 未登录' });
  }
  try {
    const payload = parseToken(token);
    if (payload.role !== 'studio') {
      return res.status(403).json({ ok: false, error: 'Studio 凭证无效' });
    }
    req.operator = { id: payload.sub, username: payload.name };
    next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Studio 登录已过期' });
  }
}

module.exports = { guardMember, guardStudio };
