const { sql } = require('../../infra/sqlite');
const { centsToLabel } = require('../fragrance/fragrance.repo');
const memberSvc = require('../member/member.service');
const brand = require('../../config/brand');
const reviewSvc = require('../review/review.service');
const showcaseSvc = require('../showcase/showcase.service');
const experience = require('../experience/experience.service');

function ok(data, message) {
  return message ? { success: true, data, message } : { success: true, data };
}

function fail(message, status = 400, extra = {}) {
  const err = Object.assign(new Error(message), { status, ...extra });
  throw err;
}

function mapProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    nickname: row.display_name,
    balance: (row.wallet_cents || 0) / 100,
    avatar: row.avatar_url || '',
    phone: row.phone || '',
    trial_count: row.trial_count || 0,
    coupon_count: row.coupon_count,
    created_at: row.joined_at
  };
}

async function loadProfileRow(memberId) {
  const m = await sql.one('SELECT * FROM members WHERE id = ?', [memberId]);
  if (!m) fail('用户不存在', 404);
  const perk = await sql.one('SELECT COUNT(*) AS n FROM member_perks WHERE member_id = ?', [memberId]);
  return mapProfile({ ...m, coupon_count: perk?.n || 0 });
}

async function fetchCart(memberId) {
  const rows = await sql.many(
    `SELECT p.id, p.fragrance_id AS product_id, p.volume_label AS spec, p.qty AS quantity, p.selected AS checked,
            f.brand, f.title AS name, f.price_cents, f.bottle_tone AS tone, f.note_tag AS tag, f.image_url AS image
     FROM scent_pouch p JOIN fragrances f ON p.fragrance_id = f.id
     WHERE p.member_id = ?`,
    [memberId]
  );
  return rows.map((r) => ({
    id: r.id,
    product_id: r.product_id,
    spec: r.spec,
    quantity: r.quantity,
    checked: r.checked,
    name: r.name,
    brand: r.brand,
    price: (r.price_cents / 100).toFixed(2),
    tone: r.tone,
    tag: r.tag,
    image: r.image || '',
    icon: 'bottle',
    bg: r.tone === 'gold' ? '#ead0ad' : '#f6dcdf'
  }));
}

function mapAddress(row) {
  return {
    id: row.id,
    name: row.recipient,
    phone: row.mobile,
    province: row.region,
    city: row.city || '',
    detail: row.street,
    is_default: row.is_primary
  };
}

async function fetchAddresses(memberId) {
  const rows = await sql.many(
    'SELECT * FROM shipping_places WHERE member_id = ? ORDER BY is_primary DESC, id DESC',
    [memberId]
  );
  return rows.map(mapAddress);
}

async function fetchCoupons(memberId) {
  return sql.many(
    `SELECT p.id, p.label AS name, p.amount_cents AS value, p.min_spend_cents AS threshold, p.valid_until AS expiry,
            CASE WHEN mp.perk_id IS NOT NULL THEN 1 ELSE 0 END AS claimed
     FROM scent_perks p
     LEFT JOIN member_perks mp ON p.id = mp.perk_id AND mp.member_id = ?`,
    [memberId]
  );
}

function mapOrder(row, reviewedIds = new Set()) {
  const tone = row.tone || 'rose';
  return {
    id: row.id,
    name: row.fragrance_title,
    spec: row.volume_label,
    price: row.paid_label.replace(/[^\d.]/g, '') || '0',
    quantity: row.qty,
    status: row.phase === '已发货' ? '待收货' : row.phase,
    address: row.ship_to,
    brand: row.brand || '香学家',
    tone,
    image: row.image || '',
    product_id: row.fragrance_id || null,
    note: row.note_line || row.volume_label,
    icon: 'bottle',
    bg: tone === 'gold' ? '#ead0ad' : '#f6dcdf',
    created_at: row.placed_at,
    reviewed: reviewedIds.has(row.id),
    can_review: row.phase === '已完成' && !reviewedIds.has(row.id)
  };
}

async function fetchOrders(memberId) {
  const reviewedIds = await reviewSvc.reviewedOrderIds(memberId);
  const rows = await sql.many(
    `SELECT o.*, f.brand, f.bottle_tone AS tone, f.note_line, f.image_url AS image
     FROM scent_orders o
     LEFT JOIN fragrances f ON f.id = o.fragrance_id OR (o.fragrance_id IS NULL AND f.title = o.fragrance_title)
     WHERE o.member_id = ? ORDER BY o.placed_at DESC`,
    [memberId]
  );
  return rows.map((r) => mapOrder(r, reviewedIds));
}

async function getProfile(memberId) {
  return loadProfileRow(memberId);
}

async function updateProfile(memberId, { nickname, avatar, phone }) {
  if (nickname !== undefined) {
    if (!String(nickname).trim()) fail('昵称不能为空');
    await sql.run('UPDATE members SET display_name = ? WHERE id = ?', [String(nickname).trim(), memberId]);
  }
  if (avatar !== undefined) {
    const value = String(avatar).trim();
    if (value.startsWith('data:')) fail('头像请通过上传接口保存', 400);
    await sql.run('UPDATE members SET avatar_url = ? WHERE id = ?', [value, memberId]);
  }
  if (phone !== undefined) {
    await sql.run('UPDATE members SET phone = ? WHERE id = ?', [String(phone).trim(), memberId]);
  }
  return loadProfileRow(memberId);
}

async function recharge(memberId, amount) {
  const val = parseFloat(amount);
  if (Number.isNaN(val) || val <= 0) fail('请输入有效的充值金额');
  await sql.run('UPDATE members SET wallet_cents = wallet_cents + ? WHERE id = ?', [Math.round(val * 100), memberId]);
  return loadProfileRow(memberId);
}

async function addCart(memberId, { product_id, spec, quantity = 1 }) {
  if (!product_id) fail('缺少商品ID');
  const f = await sql.one('SELECT id, volume FROM fragrances WHERE id = ?', [product_id]);
  if (!f) fail('香氛不存在', 404);
  const vol = spec || f.volume;
  const exist = await sql.one(
    'SELECT id, qty FROM scent_pouch WHERE member_id = ? AND fragrance_id = ? AND volume_label = ?',
    [memberId, product_id, vol]
  );
  if (exist) {
    await sql.run('UPDATE scent_pouch SET qty = qty + ? WHERE id = ?', [quantity, exist.id]);
  } else {
    await sql.run(
      'INSERT INTO scent_pouch (member_id, fragrance_id, volume_label, qty, selected) VALUES (?, ?, ?, ?, 1)',
      [memberId, product_id, vol, quantity]
    );
  }
  return fetchCart(memberId);
}

async function updateCart(memberId, { id, quantity, checked }) {
  if (!id) fail('缺少购物车项ID');
  if (id === 'all') {
    if (checked !== undefined) {
      await sql.run('UPDATE scent_pouch SET selected = ? WHERE member_id = ?', [checked ? 1 : 0, memberId]);
    }
  } else {
    const owned = await sql.one('SELECT id FROM scent_pouch WHERE id = ? AND member_id = ?', [id, memberId]);
    if (!owned) fail('购物车项不存在', 404);
    if (quantity !== undefined) {
      if (quantity <= 0) {
        await sql.run('DELETE FROM scent_pouch WHERE id = ? AND member_id = ?', [id, memberId]);
      } else {
        await sql.run('UPDATE scent_pouch SET qty = ? WHERE id = ? AND member_id = ?', [quantity, id, memberId]);
      }
    }
    if (checked !== undefined) {
      await sql.run('UPDATE scent_pouch SET selected = ? WHERE id = ? AND member_id = ?', [checked ? 1 : 0, id, memberId]);
    }
  }
  return fetchCart(memberId);
}

async function deleteCart(memberId, id) {
  if (!id) fail('缺少购物车项ID');
  await sql.run('DELETE FROM scent_pouch WHERE id = ? AND member_id = ?', [id, memberId]);
  return fetchCart(memberId);
}

async function clearCart(memberId) {
  await sql.run('DELETE FROM scent_pouch WHERE member_id = ?', [memberId]);
  return [];
}

async function addAddress(memberId, body) {
  const { name, phone, province, city = '', detail, is_default } = body;
  if (!name || !phone || !province || !detail) fail('缺少必要地址参数');
  if (is_default) await sql.run('UPDATE shipping_places SET is_primary = 0 WHERE member_id = ?', [memberId]);
  await sql.run(
    `INSERT INTO shipping_places (member_id, recipient, mobile, region, city, street, is_primary)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [memberId, name, phone, province, city, detail, is_default ? 1 : 0]
  );
  return fetchAddresses(memberId);
}

async function updateAddress(memberId, id, body) {
  const exist = await sql.one('SELECT * FROM shipping_places WHERE id = ? AND member_id = ?', [id, memberId]);
  if (!exist) fail('收货地址不存在', 404);
  const isDefault = body.is_default !== undefined ? (body.is_default ? 1 : 0) : exist.is_primary;
  if (isDefault && !exist.is_primary) {
    await sql.run('UPDATE shipping_places SET is_primary = 0 WHERE member_id = ?', [memberId]);
  }
  await sql.run(
    `UPDATE shipping_places SET recipient=?, mobile=?, region=?, city=?, street=?, is_primary=?
     WHERE id=? AND member_id=?`,
    [
      body.name ?? exist.recipient,
      body.phone ?? exist.mobile,
      body.province ?? exist.region,
      body.city ?? exist.city,
      body.detail ?? exist.street,
      isDefault,
      id,
      memberId
    ]
  );
  return fetchAddresses(memberId);
}

async function setDefaultAddress(memberId, id) {
  const exist = await sql.one('SELECT id FROM shipping_places WHERE id = ? AND member_id = ?', [id, memberId]);
  if (!exist) fail('收货地址不存在', 404);
  await sql.run('UPDATE shipping_places SET is_primary = 0 WHERE member_id = ?', [memberId]);
  await sql.run('UPDATE shipping_places SET is_primary = 1 WHERE id = ? AND member_id = ?', [id, memberId]);
  return fetchAddresses(memberId);
}

async function deleteAddress(memberId, id) {
  await sql.run('DELETE FROM shipping_places WHERE id = ? AND member_id = ?', [id, memberId]);
  return fetchAddresses(memberId);
}

async function claimCoupon(memberId, couponId) {
  if (!couponId) fail('缺少优惠券ID');
  const perk = await sql.one('SELECT id FROM scent_perks WHERE id = ?', [couponId]);
  if (!perk) fail('优惠券不存在', 404);
  await sql.run('INSERT OR IGNORE INTO member_perks (member_id, perk_id) VALUES (?, ?)', [memberId, couponId]);
  return fetchCoupons(memberId);
}

async function checkout(memberId, body) {
  const { id, name, spec, price, quantity = 1, address, product_id } = body;
  if (!id || !name) fail('缺少订单必要参数');
  const shipTo = address || '未设置收货地址';
  const fragranceId = product_id || (/^\d+$/.test(String(id)) ? Number(id) : null);
  await sql.run(
    `INSERT INTO scent_orders (id, member_id, fragrance_id, fragrance_title, volume_label, paid_label, qty, phase, ship_to, boutique_label, placed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, '待付款', ?, ?, datetime('now', 'localtime'))`,
    [id, memberId, fragranceId, name, spec || '', `¥ ${price}`, quantity, shipTo, brand.storeLabel]
  );
  return fetchOrders(memberId);
}

async function removePaidItemFromCart(memberId, order) {
  if (!order.fragrance_id || !order.volume_label) return;
  await sql.run('DELETE FROM scent_pouch WHERE member_id = ? AND fragrance_id = ? AND volume_label = ?', [
    memberId,
    order.fragrance_id,
    order.volume_label
  ]);
}

async function restoreCartFromOrder(memberId, order) {
  if (!order.fragrance_id || !order.volume_label) return;
  const existing = await sql.one(
    'SELECT id FROM scent_pouch WHERE member_id = ? AND fragrance_id = ? AND volume_label = ?',
    [memberId, order.fragrance_id, order.volume_label]
  );
  if (existing) return;
  await sql.run(
    'INSERT INTO scent_pouch (member_id, fragrance_id, volume_label, qty, selected) VALUES (?, ?, ?, ?, 1)',
    [memberId, order.fragrance_id, order.volume_label, order.qty || 1]
  );
}

async function assertOrder(memberId, orderId) {
  const order = await sql.one('SELECT * FROM scent_orders WHERE id = ? AND member_id = ?', [orderId, memberId]);
  if (!order) fail('订单不存在', 404);
  return order;
}

async function payOrder(memberId, orderId) {
  const order = await assertOrder(memberId, orderId);
  if (order.phase !== '待付款') fail('当前订单状态不可支付');
  const unitPrice = parseFloat(String(order.paid_label).replace(/[^\d.]/g, '')) || 0;
  const totalCents = Math.round(unitPrice * (order.qty || 1) * 100);
  const member = await sql.one('SELECT wallet_cents FROM members WHERE id = ?', [memberId]);
  if ((member.wallet_cents || 0) < totalCents) {
    fail('香氛卡余额不足，请先充值', 402, { code: 'INSUFFICIENT_BALANCE' });
  }
  await sql.run('UPDATE members SET wallet_cents = wallet_cents - ? WHERE id = ?', [totalCents, memberId]);
  await sql.run("UPDATE scent_orders SET phase = '待发货' WHERE id = ? AND member_id = ?", [orderId, memberId]);
  await removePaidItemFromCart(memberId, order);
  return fetchOrders(memberId);
}

async function cancelOrder(memberId, orderId) {
  const order = await assertOrder(memberId, orderId);
  if (!['待付款', '待发货'].includes(order.phase)) fail('当前订单状态不可取消');
  if (order.phase === '待发货') {
    const unitPrice = parseFloat(String(order.paid_label).replace(/[^\d.]/g, '')) || 0;
    const totalCents = Math.round(unitPrice * (order.qty || 1) * 100);
    await sql.run('UPDATE members SET wallet_cents = wallet_cents + ? WHERE id = ?', [totalCents, memberId]);
  }
  await sql.run("UPDATE scent_orders SET phase = '已取消' WHERE id = ? AND member_id = ?", [orderId, memberId]);
  if (['待付款', '待发货'].includes(order.phase)) {
    await restoreCartFromOrder(memberId, order);
  }
  return fetchOrders(memberId);
}

async function receiveOrder(memberId, orderId) {
  const order = await assertOrder(memberId, orderId);
  if (!['待收货', '已发货'].includes(order.phase)) fail('当前订单状态不可确认收货');
  await sql.run("UPDATE scent_orders SET phase = '已完成' WHERE id = ? AND member_id = ?", [orderId, memberId]);
  return fetchOrders(memberId);
}

async function fetchFavorites(memberId) {
  const rows = await sql.many('SELECT fragrance_id AS product_id FROM member_wishes WHERE member_id = ?', [memberId]);
  return rows.map((r) => r.product_id);
}

async function toggleFavorite(memberId, product_id) {
  if (!product_id) fail('缺少商品 ID');
  const exist = await sql.one('SELECT 1 FROM member_wishes WHERE member_id = ? AND fragrance_id = ?', [memberId, product_id]);
  if (exist) {
    await sql.run('DELETE FROM member_wishes WHERE member_id = ? AND fragrance_id = ?', [memberId, product_id]);
  } else {
    await sql.run('INSERT INTO member_wishes (member_id, fragrance_id) VALUES (?, ?)', [memberId, product_id]);
  }
  return fetchFavorites(memberId);
}

async function fetchAfterSales(memberId) {
  return sql.many(
    `SELECT a.id, a.order_ref AS order_id, a.item_title AS order_name, a.item_volume AS order_spec,
            a.item_paid AS order_price, a.reason, a.phase AS status, a.studio_reply AS admin_reply,
            a.opened_at AS created_at, a.updated_at
     FROM care_tickets a WHERE a.member_id = ? ORDER BY a.opened_at DESC`,
    [memberId]
  );
}

async function createAfterSale(memberId, { order_id, reason }) {
  if (!order_id || !String(reason || '').trim()) fail('请填写售后原因');
  const order = await assertOrder(memberId, order_id);
  if (!['待收货', '已完成', '已发货'].includes(order.phase)) fail('当前订单状态不可申请售后');
  const pending = await sql.one(
    "SELECT id FROM care_tickets WHERE member_id = ? AND order_ref = ? AND phase = '处理中'",
    [memberId, order_id]
  );
  if (pending) fail('该订单已有处理中的售后申请', 409);
  await sql.run(
    `INSERT INTO care_tickets (member_id, order_ref, item_title, item_volume, item_paid, reason, phase)
     VALUES (?, ?, ?, ?, ?, ?, '处理中')`,
    [memberId, order_id, order.fragrance_title, order.volume_label, order.paid_label, String(reason).trim()]
  );
  return fetchAfterSales(memberId);
}

async function getHomePayload() {
  const [data, whispers] = await Promise.all([showcaseSvc.publicShowcase(), experience.recentWhispers(4)]);
  return {
    banners: (data.slides || []).map((s) => ({
      id: s.id,
      tag: s.chip,
      title: s.headline,
      desc: s.subline,
      gradient: s.wash
    })),
    hotProducts: [...(data.editors_pick || []), ...(data.fresh_arrivals || [])],
    editorsPick: data.editors_pick || [],
    freshArrivals: data.fresh_arrivals || [],
    flashProducts: data.limited || [],
    featured: data.featured,
    scentNotes: data.scent_notes,
    recentWhispers: whispers,
    serverTime: data.server_time
  };
}

module.exports = {
  ok,
  fail,
  getProfile,
  updateProfile,
  recharge,
  fetchCart,
  addCart,
  updateCart,
  deleteCart,
  clearCart,
  fetchAddresses,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
  fetchCoupons,
  claimCoupon,
  fetchOrders,
  checkout,
  payOrder,
  cancelOrder,
  receiveOrder,
  fetchFavorites,
  toggleFavorite,
  fetchAfterSales,
  createAfterSale,
  getHomePayload,
  reviewStatus: reviewSvc.reviewStatus,
  submitReview: reviewSvc.submitReview
};
