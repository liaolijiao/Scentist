const { hashSecret, checkSecret, studioToken } = require('../../infra/jwt');
const { sql } = require('../../infra/sqlite');
const { centsToLabel, mapFragrance } = require('../fragrance/fragrance.repo');
const showcase = require('../showcase/showcase.service');
const { SHOWCASE_DEFAULTS } = require('../../database/seed');

async function syncCuratedIdsFromFlags() {
  const row = await sql.one("SELECT value FROM studio_kv WHERE key = 'showcase_layout'");
  let layout = { ...SHOWCASE_DEFAULTS };
  if (row) {
    try {
      layout = { ...SHOWCASE_DEFAULTS, ...JSON.parse(row.value) };
    } catch {
      layout = { ...SHOWCASE_DEFAULTS };
    }
  }

  const [editors, arrivals, limited] = await Promise.all([
    sql.many('SELECT id FROM fragrances WHERE is_editors_pick = 1 ORDER BY id ASC'),
    sql.many('SELECT id FROM fragrances WHERE is_fresh_arrival = 1 ORDER BY id ASC'),
    sql.many('SELECT id FROM fragrances WHERE is_limited = 1 ORDER BY id ASC')
  ]);

  layout.editor_ids = editors.map((r) => r.id);
  layout.arrival_ids = arrivals.map((r) => r.id);
  layout.limited_ids = limited.map((r) => r.id);

  await sql.run(
    "INSERT OR REPLACE INTO studio_kv (key, value) VALUES ('showcase_layout', ?)",
    [JSON.stringify(layout)]
  );
  return layout;
}
const experience = require('../experience/experience.service');

async function studioLogin({ username, password }) {
  if (!username || !password) throw Object.assign(new Error('账号和密码不能为空'), { status: 400 });
  const op = await sql.one('SELECT * FROM studio_operators WHERE username = ?', [username.trim()]);
  if (!op || !checkSecret(password, op.secret_hash)) {
    throw Object.assign(new Error('Studio 账号或密码错误'), { status: 401 });
  }
  return {
    token: studioToken(op),
    operator: { id: op.id, username: op.username }
  };
}

async function overview() {
  const [
    members,
    fragrances,
    orders,
    pendingShip,
    openCare,
    wishes,
    trials,
    slumber,
    wallet,
    limited,
    editorsPick,
    noteRows,
    pipelineRows,
    longingRows,
    whisperRows,
    recentOrders
  ] = await Promise.all([
    sql.one('SELECT COUNT(*) AS n FROM members'),
    sql.one('SELECT COUNT(*) AS n FROM fragrances'),
    sql.one('SELECT COUNT(*) AS n FROM scent_orders'),
    sql.one("SELECT COUNT(*) AS n FROM scent_orders WHERE phase IN ('待付款', '待发货')"),
    sql.one("SELECT COUNT(*) AS n FROM care_tickets WHERE phase = '处理中'"),
    sql.one('SELECT COUNT(*) AS n FROM member_wishes'),
    sql.one('SELECT COALESCE(SUM(trial_count), 0) AS n FROM members'),
    sql.one('SELECT COUNT(*) AS n FROM members WHERE frozen = 1'),
    sql.one('SELECT COALESCE(SUM(wallet_cents), 0) AS n FROM members'),
    sql.one('SELECT COUNT(*) AS n FROM fragrances WHERE is_limited = 1'),
    sql.one('SELECT COUNT(*) AS n FROM fragrances WHERE is_editors_pick = 1'),
    sql.many(
      `SELECT note_tag AS tag, COUNT(*) AS count FROM fragrances
       WHERE note_tag != '' GROUP BY note_tag ORDER BY count DESC LIMIT 8`
    ),
    sql.many('SELECT phase, COUNT(*) AS count FROM scent_orders GROUP BY phase'),
    sql.many(
      `SELECT f.id, f.title AS name, f.note_tag AS tag, f.bottle_tone AS tone, COUNT(w.fragrance_id) AS score
       FROM member_wishes w JOIN fragrances f ON f.id = w.fragrance_id
       GROUP BY f.id ORDER BY score DESC LIMIT 5`
    ),
    sql.many(
      `SELECT v.alias, v.stars, v.body, v.volume_label AS spec, f.title AS fragrance, v.voiced_at
       FROM fragrance_voices v JOIN fragrances f ON f.id = v.fragrance_id
       ORDER BY v.id DESC LIMIT 4`
    ),
    sql.many(
      `SELECT o.id, o.fragrance_title, o.phase, o.placed_at, m.display_name AS member_name
       FROM scent_orders o LEFT JOIN members m ON m.id = o.member_id
       ORDER BY o.placed_at DESC LIMIT 5`
    )
  ]);

  const noteTotal = noteRows.reduce((s, r) => s + r.count, 0) || 1;
  const note_map = noteRows.map((r) => ({
    tag: r.tag,
    count: r.count,
    pct: Math.round((r.count / noteTotal) * 100)
  }));

  const phaseLabels = {
    待付款: '待付香单',
    待发货: '调香室备货',
    待收货: '在途香气',
    已发货: '在途香气',
    已完成: '已入香柜',
    已取消: '已撤回'
  };
  const scent_flow = pipelineRows.map((r) => ({
    phase: r.phase,
    label: phaseLabels[r.phase] || r.phase,
    count: r.count
  }));

  const curator_inbox = [];
  if (openCare.n > 0) {
    curator_inbox.push({
      id: 'care',
      kind: 'care',
      title: `${openCare.n} 条香气申诉待复`,
      detail: '会员对订单提出售后，需奈奈或顾问给出处理意见',
      page: 'after-sales'
    });
  }
  if (pendingShip.n > 0) {
    curator_inbox.push({
      id: 'ship',
      kind: 'ship',
      title: `${pendingShip.n} 单待履约`,
      detail: '待付款或待发货的香单，建议今日完成备货/确认',
      page: 'orders'
    });
  }
  if (editorsPick.n < 2) {
    curator_inbox.push({
      id: 'pick',
      kind: 'curate',
      title: '编辑精选偏少',
      detail: `当前仅 ${editorsPick.n} 款编辑精选，首页策展建议至少 2 款`,
      page: 'fragrances'
    });
  }
  if (limited.n > 0 && orders.n === 0) {
    curator_inbox.push({
      id: 'limited',
      kind: 'spark',
      title: `${limited.n} 款限时香在架`,
      detail: '尚无成交，可为限时款配置首页聚光灯或礼遇组合',
      page: 'showcase'
    });
  }
  if (curator_inbox.length === 0) {
    curator_inbox.push({
      id: 'calm',
      kind: 'calm',
      title: '今日调香台清闲',
      detail: '履约与申诉均已清空，适合更新首页策展或录入新香评',
      page: 'showcase'
    });
  }

  const topTag = note_map[0]?.tag;
  const atelier_brief = topTag
    ? `馆藏以「${topTag}」性格最集中（${note_map[0].pct}%）。${
        wishes.n > 0 ? `会员心愿 ${wishes.n} 条，` : ''
      }累计试香 ${trials.n} 次。${openCare.n ? '优先处理香气申诉。' : '可安排新一轮首页香气叙事。'}`
    : '尚未形成香调分布，建议先完善香氛目录与首页策展。';

  return {
    pulse: {
      members: members.n,
      fragrances: fragrances.n,
      orders: orders.n,
      pending_fulfillment: pendingShip.n,
      open_care: openCare.n,
      wishes: wishes.n,
      trial_sessions: trials.n,
      slumber_profiles: slumber.n,
      wallet_pool_yuan: Math.round(wallet.n / 100),
      limited_on_shelf: limited.n
    },
    note_map,
    scent_flow,
    longing_board: longingRows,
    recent_whispers: whisperRows,
    recent_orders: recentOrders,
    curator_inbox,
    atelier_brief
  };
}

async function allFragrances() {
  const rows = await sql.many('SELECT * FROM fragrances ORDER BY id ASC');
  return rows.map(mapFragrance);
}

async function resolveNoteFields(note_id, note_tag) {
  const tag = String(note_tag || '').trim();
  const id = note_id ? Number(note_id) : null;

  if (id) {
    const note = await sql.one('SELECT id, label FROM scent_notes WHERE id = ?', [id]);
    if (note) return { note_id: note.id, note_tag: note.label };
  }
  if (tag) {
    const note = await sql.one('SELECT id, label FROM scent_notes WHERE label = ?', [tag]);
    if (note) return { note_id: note.id, note_tag: note.label };
  }
  return { note_id: id, note_tag: tag };
}

async function upsertFragrance(body) {
  const resolvedNote = await resolveNoteFields(body.note_id, body.tag || body.note_tag);
  const fields = {
    id: body.id,
    brand: body.brand || '',
    title: body.title,
    note_line: body.note || body.note_line || '',
    story: body.desc || body.story || '',
    volume: body.ml || body.volume || '',
    price_cents: body.price_cents || Math.round(parseFloat(String(body.price).replace(/[^\d.]/g, '')) * 100) || 0,
    note_tag: resolvedNote.note_tag,
    bottle_tone: body.tone || body.bottle_tone || 'rose',
    note_id: resolvedNote.note_id,
    badge: body.badge || '',
    image_url: String(body.image_url || body.image || '').trim(),
    is_limited: body.is_limited ? 1 : 0,
    is_editors_pick: body.is_editors_pick ? 1 : 0,
    is_fresh_arrival: body.is_fresh_arrival ? 1 : 0
  };
  if (!fields.title) throw Object.assign(new Error('名称不能为空'), { status: 400 });

  const exist = fields.id ? await sql.one('SELECT id FROM fragrances WHERE id = ?', [fields.id]) : null;
  if (exist) {
    await sql.run(
      `UPDATE fragrances SET brand=?, title=?, note_line=?, story=?, volume=?, price_cents=?,
       note_tag=?, bottle_tone=?, note_id=?, badge=?, image_url=?, is_limited=?, is_editors_pick=?, is_fresh_arrival=?
       WHERE id=?`,
      [fields.brand, fields.title, fields.note_line, fields.story, fields.volume, fields.price_cents,
        fields.note_tag, fields.bottle_tone, fields.note_id, fields.badge, fields.image_url, fields.is_limited,
        fields.is_editors_pick, fields.is_fresh_arrival, fields.id]
    );
    await syncCuratedIdsFromFlags();
    return mapFragrance(await sql.one('SELECT * FROM fragrances WHERE id = ?', [fields.id]));
  }

  const maxId = await sql.one('SELECT COALESCE(MAX(id), 1000) AS m FROM fragrances');
  const newId = fields.id || maxId.m + 1;
  await sql.run(
    `INSERT INTO fragrances (id, brand, title, note_line, story, volume, price_cents, note_tag, bottle_tone, note_id, badge, image_url, is_limited, is_editors_pick, is_fresh_arrival)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [newId, fields.brand, fields.title, fields.note_line, fields.story, fields.volume, fields.price_cents,
      fields.note_tag, fields.bottle_tone, fields.note_id, fields.badge, fields.image_url, fields.is_limited,
      fields.is_editors_pick, fields.is_fresh_arrival]
  );
  await syncCuratedIdsFromFlags();
  return mapFragrance(await sql.one('SELECT * FROM fragrances WHERE id = ?', [newId]));
}

async function removeFragrance(id) {
  await sql.run('DELETE FROM fragrances WHERE id = ?', [id]);
  await syncCuratedIdsFromFlags();
}

async function allMembers() {
  return sql.many(
    `SELECT id, username, display_name, avatar_url, wallet_cents, trial_count, frozen, freeze_reason, joined_at
     FROM members ORDER BY id ASC`
  );
}

async function allOrders() {
  return sql.many(
    `SELECT o.*, m.display_name AS member_name FROM scent_orders o
     LEFT JOIN members m ON o.member_id = m.id ORDER BY o.placed_at DESC`
  );
}

async function advanceOrder(id, phase) {
  const shipPhase = phase === '已发货' ? '待收货' : phase;
  await sql.run('UPDATE scent_orders SET phase = ? WHERE id = ?', [shipPhase, id]);
  return sql.one('SELECT * FROM scent_orders WHERE id = ?', [id]);
}

async function grantTrialCredit(id, { sessions = 1 } = {}) {
  const member = await sql.one('SELECT id FROM members WHERE id = ?', [id]);
  if (!member) throw Object.assign(new Error('会员不存在'), { status: 404 });
  const n = Math.max(1, parseInt(sessions, 10) || 1);
  await sql.run('UPDATE members SET trial_count = trial_count + ? WHERE id = ?', [n, id]);
  return sql.one(
    `SELECT id, username, display_name, avatar_url, wallet_cents, trial_count, frozen, freeze_reason, joined_at
     FROM members WHERE id = ?`,
    [id]
  );
}

async function rechargeMember(id, amount) {
  const val = parseFloat(amount);
  if (Number.isNaN(val) || val <= 0) {
    throw Object.assign(new Error('请输入有效的充值金额'), { status: 400 });
  }
  const member = await sql.one('SELECT id FROM members WHERE id = ?', [id]);
  if (!member) throw Object.assign(new Error('会员不存在'), { status: 404 });
  await sql.run('UPDATE members SET wallet_cents = wallet_cents + ? WHERE id = ?', [Math.round(val * 100), id]);
  return sql.one(
    `SELECT id, username, display_name, avatar_url, wallet_cents, trial_count, frozen, freeze_reason, joined_at
     FROM members WHERE id = ?`,
    [id]
  );
}

async function setMemberStatus(id, { frozen, reason }) {
  const member = await sql.one('SELECT id FROM members WHERE id = ?', [id]);
  if (!member) throw Object.assign(new Error('会员不存在'), { status: 404 });
  if (frozen) {
    const freezeReason = String(reason || '').trim();
    if (!freezeReason) throw Object.assign(new Error('冻结时必须填写原因'), { status: 400 });
    await sql.run('UPDATE members SET frozen = 1, freeze_reason = ? WHERE id = ?', [freezeReason, id]);
  } else {
    await sql.run('UPDATE members SET frozen = 0, freeze_reason = ? WHERE id = ?', ['', id]);
  }
  return sql.one(
    `SELECT id, username, display_name, avatar_url, wallet_cents, trial_count, frozen, freeze_reason, joined_at
     FROM members WHERE id = ?`,
    [id]
  );
}

async function allPerks() {
  return sql.many('SELECT * FROM scent_perks ORDER BY id ASC');
}

async function upsertPerk(body) {
  const label = String(body.label || '').trim();
  if (!label) throw Object.assign(new Error('礼遇名称不能为空'), { status: 400 });
  const amountCents = body.amount_cents ?? Math.round(parseFloat(body.amount_yuan || 0) * 100);
  const minSpendCents = body.min_spend_cents ?? Math.round(parseFloat(body.threshold_yuan || 0) * 100);
  const validUntil = body.valid_until || body.expiry;
  if (!validUntil) throw Object.assign(new Error('请填写有效期'), { status: 400 });

  const perkId = body.id || `p${Date.now()}`;
  const exist = await sql.one('SELECT id FROM scent_perks WHERE id = ?', [perkId]);
  if (exist) {
    await sql.run(
      'UPDATE scent_perks SET label = ?, amount_cents = ?, min_spend_cents = ?, valid_until = ? WHERE id = ?',
      [label, amountCents, minSpendCents, validUntil, perkId]
    );
  } else {
    await sql.run(
      'INSERT INTO scent_perks (id, label, amount_cents, min_spend_cents, valid_until) VALUES (?, ?, ?, ?, ?)',
      [perkId, label, amountCents, minSpendCents, validUntil]
    );
  }
  return sql.one('SELECT * FROM scent_perks WHERE id = ?', [perkId]);
}

async function removePerk(id) {
  await sql.run('DELETE FROM member_perks WHERE perk_id = ?', [id]);
  await sql.run('DELETE FROM scent_perks WHERE id = ?', [id]);
}

async function allAfterSales() {
  return sql.many(
    `SELECT a.*, m.username AS member_username, m.display_name AS member_name
     FROM care_tickets a
     LEFT JOIN members m ON m.id = a.member_id
     ORDER BY a.opened_at DESC`
  );
}

async function updateAfterSale(id, { phase, studio_reply }) {
  const allowed = ['处理中', '已完成', '已驳回'];
  if (phase && !allowed.includes(phase)) {
    throw Object.assign(new Error('无效的售后状态'), { status: 400 });
  }
  const row = await sql.one('SELECT id FROM care_tickets WHERE id = ?', [id]);
  if (!row) throw Object.assign(new Error('售后记录不存在'), { status: 404 });
  await sql.run(
    `UPDATE care_tickets
     SET phase = COALESCE(?, phase),
         studio_reply = COALESCE(?, studio_reply),
         updated_at = datetime('now', 'localtime')
     WHERE id = ?`,
    [phase || null, studio_reply !== undefined ? String(studio_reply).trim() : null, id]
  );
  return sql.one(
    `SELECT a.*, m.username AS member_username, m.display_name AS member_name
     FROM care_tickets a LEFT JOIN members m ON m.id = a.member_id WHERE a.id = ?`,
    [id]
  );
}

async function allNotes() {
  return sql.many('SELECT * FROM scent_notes ORDER BY id');
}

async function upsertNote(body) {
  const label = String(body.label || '').trim();
  if (!label) throw Object.assign(new Error('香调名称不能为空'), { status: 400 });
  const palette = String(body.palette || '').trim();
  const id = body.id ? Number(body.id) : null;
  if (id) {
    await sql.run('UPDATE scent_notes SET label = ?, palette = ? WHERE id = ?', [label, palette, id]);
    return sql.one('SELECT * FROM scent_notes WHERE id = ?', [id]);
  }
  const result = await sql.run('INSERT INTO scent_notes (label, palette) VALUES (?, ?)', [label, palette]);
  return sql.one('SELECT * FROM scent_notes WHERE id = ?', [result.lastId]);
}

async function removeNote(id) {
  const noteId = Number(id);
  const used = await sql.one('SELECT COUNT(*) AS n FROM fragrances WHERE note_id = ?', [noteId]);
  if (used?.n > 0) {
    throw Object.assign(new Error('仍有香氛关联此香调，请先调整香氛'), { status: 400 });
  }
  await sql.run('DELETE FROM scent_notes WHERE id = ?', [noteId]);
}


async function studioSubscription() {
  return experience.studioSubscription();
}

async function saveSubscription(body) {
  return experience.saveSubscription(body);
}

async function studioAdvisorPlan() {
  return experience.studioAdvisorPlan();
}

async function saveAdvisorPlan(body) {
  return experience.saveAdvisorPlan(body);
}

module.exports = {
  studioLogin,
  overview,
  allFragrances,
  upsertFragrance,
  removeFragrance,
  allMembers,
  allOrders,
  advanceOrder,
  grantTrialCredit,
  rechargeMember,
  setMemberStatus,
  allPerks,
  upsertPerk,
  removePerk,
  allAfterSales,
  updateAfterSale,
  allNotes,
  upsertNote,
  removeNote,
  studioSubscription,
  saveSubscription,
  studioAdvisorPlan,
  saveAdvisorPlan,
  studioLayout: showcase.studioLayout,
  saveLayout: showcase.saveLayout
};
