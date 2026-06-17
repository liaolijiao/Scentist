const { hashSecret, checkSecret, memberToken } = require('../../infra/jwt');
const { sql } = require('../../infra/sqlite');
const brand = require('../../config/brand');

async function register({ username, password, display_name }) {
  if (!username || !password) throw Object.assign(new Error('用户名和密码不能为空'), { status: 400 });
  if (String(username).length < 3) throw Object.assign(new Error('用户名至少 3 个字符'), { status: 400 });
  if (String(password).length < 6) throw Object.assign(new Error('密码至少 6 位'), { status: 400 });

  const taken = await sql.one('SELECT id FROM members WHERE username = ?', [username.trim()]);
  if (taken) throw Object.assign(new Error('用户名已被注册'), { status: 409 });

  const name = (display_name && String(display_name).trim()) || username.trim();
  const { lastId } = await sql.run(
    'INSERT INTO members (username, secret_hash, display_name) VALUES (?, ?, ?)',
    [username.trim(), hashSecret(password), name]
  );
  const member = await sql.one('SELECT id, username, display_name FROM members WHERE id = ?', [lastId]);
  return { token: memberToken(member), member: { id: member.id, username: member.username, display_name: member.display_name } };
}

async function login({ username, password }) {
  if (!username || !password) throw Object.assign(new Error('用户名和密码不能为空'), { status: 400 });
  const member = await sql.one('SELECT * FROM members WHERE username = ?', [username.trim()]);
  if (!member || !checkSecret(password, member.secret_hash)) {
    throw Object.assign(new Error('用户名或密码错误'), { status: 401 });
  }
  if (member.frozen) {
    throw Object.assign(new Error('香气档案已休眠'), {
      status: 403,
      code: 'FROZEN',
      reason: member.freeze_reason || '顾问复核中，暂不可登录'
    });
  }
  return {
    token: memberToken(member),
    member: { id: member.id, username: member.username, display_name: member.display_name }
  };
}

async function loadProfile(memberId) {
  const m = await sql.one(
    'SELECT id, username, display_name, wallet_cents, trial_count, avatar_url, phone, joined_at FROM members WHERE id = ?',
    [memberId]
  );
  if (!m) throw Object.assign(new Error('用户不存在'), { status: 404 });
  const perks = await sql.one('SELECT COUNT(*) AS n FROM member_perks WHERE member_id = ?', [memberId]);
  const orders = await sql.one('SELECT COUNT(*) AS n FROM scent_orders WHERE member_id = ?', [memberId]);
  return {
    id: m.id,
    username: m.username,
    display_name: m.display_name,
    wallet: m.wallet_cents / 100,
    trial_count: m.trial_count,
    avatar: m.avatar_url,
    phone: m.phone,
    perk_count: perks?.n || 0,
    order_count: orders?.n || 0,
    joined_at: m.joined_at
  };
}

async function updateProfile(memberId, { display_name, avatar }) {
  if (display_name !== undefined) {
    if (!String(display_name).trim()) throw Object.assign(new Error('昵称不能为空'), { status: 400 });
    await sql.run('UPDATE members SET display_name = ? WHERE id = ?', [String(display_name).trim(), memberId]);
  }
  if (avatar !== undefined) {
    await sql.run('UPDATE members SET avatar_url = ? WHERE id = ?', [String(avatar).trim(), memberId]);
  }
  return loadProfile(memberId);
}

function matchAdvisorReply(question) {
  const text = String(question || '');
  for (const item of brand.chatFaq) {
    if ((item.keywords || []).some((k) => text.includes(k))) return item.answer;
  }
  return brand.chatFallback;
}

async function publicBrandProfile() {
  const row = await sql.one("SELECT value FROM studio_kv WHERE key = 'brand_profile'");
  if (!row) {
    return {
      brandName: brand.name,
      brandSubtitle: brand.subtitle,
      storeName: brand.storeLabel,
      guaranteeTags: brand.guaranteeTags,
      memberPerkAmount: brand.memberPerkAmount,
      chatWelcome: brand.chatWelcome,
      chatQuickQuestions: brand.chatQuickQuestions,
      scentNotes: brand.scentNotes
    };
  }
  try {
    return { scentNotes: brand.scentNotes, ...JSON.parse(row.value) };
  } catch {
    return { scentNotes: brand.scentNotes };
  }
}

module.exports = {
  register,
  login,
  loadProfile,
  updateProfile,
  matchAdvisorReply,
  publicBrandProfile
};
