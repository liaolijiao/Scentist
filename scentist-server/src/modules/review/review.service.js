const { sql } = require('../../infra/sqlite');
const { getFragrance } = require('../fragrance/fragrance.repo');

function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

function maskAlias(displayName, username) {
  const base = String(displayName || username || '会员').trim();
  if (base.length <= 1) return `${base}***`;
  if (base.length === 2) return `${base[0]}***`;
  return `${base[0]}***${base[base.length - 1]}`;
}

async function resolveFragranceId(order, productId) {
  if (productId) return Number(productId);
  if (order.fragrance_id) return Number(order.fragrance_id);
  const row = await sql.one('SELECT id FROM fragrances WHERE title = ? LIMIT 1', [order.fragrance_title]);
  return row?.id || null;
}

async function assertOwnedOrder(memberId, orderId) {
  const order = await sql.one('SELECT * FROM scent_orders WHERE id = ? AND member_id = ?', [orderId, memberId]);
  if (!order) fail('订单不存在', 404);
  return order;
}

async function hasReview(memberId, orderId) {
  const row = await sql.one(
    'SELECT id FROM fragrance_voices WHERE member_id = ? AND order_ref = ?',
    [memberId, orderId]
  );
  return !!row;
}

async function reviewStatus(memberId, { order_id, product_id } = {}) {
  if (order_id) {
    const order = await assertOwnedOrder(memberId, order_id);
    const reviewed = await hasReview(memberId, order_id);
    const fragId = await resolveFragranceId(order, product_id);
    return {
      order_id: order.id,
      product_id: fragId,
      can_review: order.phase === '已完成' && !reviewed,
      reviewed,
      status: order.phase
    };
  }

  if (product_id) {
    const completed = await sql.many(
      `SELECT o.* FROM scent_orders o
       WHERE o.member_id = ? AND o.phase = '已完成'
       AND (o.fragrance_id = ? OR o.fragrance_title = (SELECT title FROM fragrances WHERE id = ?))
       ORDER BY o.placed_at DESC`,
      [memberId, product_id, product_id]
    );
    for (const order of completed) {
      if (!(await hasReview(memberId, order.id))) {
        return {
          order_id: order.id,
          product_id: Number(product_id),
          can_review: true,
          reviewed: false,
          status: order.phase
        };
      }
    }
    const anyReview = await sql.one(
      'SELECT order_ref FROM fragrance_voices WHERE member_id = ? AND fragrance_id = ? LIMIT 1',
      [memberId, product_id]
    );
    return {
      order_id: null,
      product_id: Number(product_id),
      can_review: false,
      reviewed: !!anyReview,
      status: completed[0]?.phase || null
    };
  }

  fail('缺少 order_id 或 product_id');
}

async function submitReview(memberId, { order_id, product_id, stars, body }) {
  if (!order_id) fail('缺少订单编号');
  const order = await assertOwnedOrder(memberId, order_id);
  if (order.phase !== '已完成') fail('确认收货后才能发布香评');

  if (await hasReview(memberId, order_id)) fail('该订单已发布香评', 409);

  const fragranceId = await resolveFragranceId(order, product_id);
  if (!fragranceId) fail('无法关联到对应香氛');

  const text = String(body || '').trim();
  if (!text) fail('请填写香评内容');
  if (text.length < 4) fail('香评内容至少 4 个字');

  const member = await sql.one('SELECT display_name, username FROM members WHERE id = ?', [memberId]);
  const alias = maskAlias(member?.display_name, member?.username);
  const starNum = Math.min(5, Math.max(1, parseInt(stars, 10) || 5));

  await sql.run(
    `INSERT INTO fragrance_voices (fragrance_id, member_id, order_ref, alias, stars, body, volume_label)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [fragranceId, memberId, order_id, alias, starNum, text, order.volume_label || '']
  );

  if (!order.fragrance_id) {
    await sql.run('UPDATE scent_orders SET fragrance_id = ? WHERE id = ? AND member_id = ?', [
      fragranceId,
      order_id,
      memberId
    ]);
  }

  const voice = await sql.one('SELECT * FROM fragrance_voices WHERE member_id = ? AND order_ref = ?', [
    memberId,
    order_id
  ]);

  return {
    id: voice.id,
    product_id: fragranceId,
    order_id,
    alias: voice.alias,
    stars: voice.stars,
    body: voice.body,
    spec: voice.volume_label,
    created_at: voice.voiced_at,
    product: await getFragrance(fragranceId)
  };
}

async function reviewedOrderIds(memberId) {
  const rows = await sql.many(
    'SELECT order_ref FROM fragrance_voices WHERE member_id = ? AND order_ref != \'\'',
    [memberId]
  );
  return new Set(rows.map((r) => r.order_ref));
}

module.exports = {
  reviewStatus,
  submitReview,
  reviewedOrderIds,
  maskAlias
};
