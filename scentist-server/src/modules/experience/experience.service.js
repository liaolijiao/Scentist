const { sql } = require('../../infra/sqlite');

const SUBSCRIPTION_DEFAULT = {
  current_theme: '六月主题：雾粉玫瑰',
  next_preview: '七月预告：冷檀与白茶',
  preference_hint: '偏好设置：低甜度 / 高留香',
  enabled: true
};

const ADVISOR_DEFAULT = {
  booking_slot: '预约视频试香：本周五 19:30',
  tips: [
    '今日建议：晚宴可选暮玫瑰淡香精',
    '肤质留香：建议选择木质琥珀基底',
    '预约视频试香：本周五 19:30'
  ]
};

async function readKv(key, fallback) {
  const row = await sql.one('SELECT value FROM studio_kv WHERE key = ?', [key]);
  if (!row) return { ...fallback };
  try {
    return { ...fallback, ...JSON.parse(row.value) };
  } catch {
    return { ...fallback };
  }
}

async function writeKv(key, value) {
  await sql.run('INSERT OR REPLACE INTO studio_kv (key, value) VALUES (?, ?)', [key, JSON.stringify(value)]);
  return value;
}

async function publicSubscription() {
  return readKv('trial_subscription', SUBSCRIPTION_DEFAULT);
}

async function studioSubscription() {
  return publicSubscription();
}

async function saveSubscription(body) {
  const current = await publicSubscription();
  const next = {
    current_theme: body.current_theme ?? current.current_theme,
    next_preview: body.next_preview ?? current.next_preview,
    preference_hint: body.preference_hint ?? current.preference_hint,
    enabled: body.enabled !== undefined ? !!body.enabled : current.enabled
  };
  return writeKv('trial_subscription', next);
}

async function publicAdvisorPlan() {
  return readKv('advisor_plan', ADVISOR_DEFAULT);
}

async function studioAdvisorPlan() {
  return publicAdvisorPlan();
}

async function saveAdvisorPlan(body) {
  const current = await publicAdvisorPlan();
  const tips =
    body.tips !== undefined
      ? String(body.tips)
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : current.tips;
  const next = {
    booking_slot: body.booking_slot ?? current.booking_slot,
    tips: tips.length ? tips : current.tips
  };
  return writeKv('advisor_plan', next);
}

async function recentWhispers(limit = 4) {
  return sql.many(
    `SELECT v.alias, v.stars, v.body, v.volume_label AS spec, f.title AS fragrance, v.voiced_at
     FROM fragrance_voices v JOIN fragrances f ON f.id = v.fragrance_id
     ORDER BY v.id DESC LIMIT ?`,
    [limit]
  );
}

module.exports = {
  publicSubscription,
  studioSubscription,
  saveSubscription,
  publicAdvisorPlan,
  studioAdvisorPlan,
  saveAdvisorPlan,
  recentWhispers,
  SUBSCRIPTION_DEFAULT,
  ADVISOR_DEFAULT
};
