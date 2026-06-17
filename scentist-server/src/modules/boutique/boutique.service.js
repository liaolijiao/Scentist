const { sql } = require('../../infra/sqlite');
const { centsToLabel } = require('../fragrance/fragrance.repo');
const brand = require('../../config/brand');

async function pouchItems(memberId) {
  return sql.many(
    `SELECT p.id AS pouch_id, f.id AS fragrance_id, f.brand, f.title AS name, f.volume AS ml,
            f.price_cents, f.bottle_tone AS tone, p.qty, p.selected AS checked, p.volume_label AS spec
     FROM scent_pouch p
     JOIN fragrances f ON p.fragrance_id = f.id
     WHERE p.member_id = ?`,
    [memberId]
  ).then((rows) =>
    rows.map((r) => ({
      ...r,
      price: centsToLabel(r.price_cents)
    }))
  );
}

async function addToPouch(memberId, fragranceId, volume, qty = 1) {
  const f = await sql.one('SELECT id, volume FROM fragrances WHERE id = ?', [fragranceId]);
  if (!f) throw Object.assign(new Error('香氛不存在'), { status: 404 });
  const vol = volume || f.volume;
  const exist = await sql.one(
    'SELECT id, qty FROM scent_pouch WHERE member_id = ? AND fragrance_id = ? AND volume_label = ?',
    [memberId, fragranceId, vol]
  );
  if (exist) {
    await sql.run('UPDATE scent_pouch SET qty = qty + ? WHERE id = ?', [qty, exist.id]);
  } else {
    await sql.run(
      'INSERT INTO scent_pouch (member_id, fragrance_id, volume_label, qty) VALUES (?, ?, ?, ?)',
      [memberId, fragranceId, vol, qty]
    );
  }
  return pouchItems(memberId);
}

async function updatePouchQty(memberId, pouchId, qty) {
  if (qty <= 0) {
    await sql.run('DELETE FROM scent_pouch WHERE id = ? AND member_id = ?', [pouchId, memberId]);
  } else {
    await sql.run('UPDATE scent_pouch SET qty = ? WHERE id = ? AND member_id = ?', [qty, pouchId, memberId]);
  }
  return pouchItems(memberId);
}

async function clearPouchItem(memberId, pouchId) {
  await sql.run('DELETE FROM scent_pouch WHERE id = ? AND member_id = ?', [pouchId, memberId]);
  return pouchItems(memberId);
}

async function listPlaces(memberId) {
  return sql.many('SELECT * FROM shipping_places WHERE member_id = ? ORDER BY is_primary DESC, id ASC', [memberId]);
}

async function savePlace(memberId, body) {
  const { recipient, mobile, region, city, street, is_primary } = body;
  if (!recipient || !mobile || !region || !street) {
    throw Object.assign(new Error('请填写完整地址'), { status: 400 });
  }
  if (is_primary) {
    await sql.run('UPDATE shipping_places SET is_primary = 0 WHERE member_id = ?', [memberId]);
  }
  const { lastId } = await sql.run(
    `INSERT INTO shipping_places (member_id, recipient, mobile, region, city, street, is_primary)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [memberId, recipient, mobile, region, city || '', street, is_primary ? 1 : 0]
  );
  return sql.one('SELECT * FROM shipping_places WHERE id = ?', [lastId]);
}

async function listPerks(memberId) {
  return sql.many(
    `SELECT p.id, p.label AS name, p.amount_cents AS value, p.min_spend_cents AS threshold, p.valid_until AS expiry,
            CASE WHEN mp.perk_id IS NOT NULL THEN 1 ELSE 0 END AS claimed
     FROM scent_perks p
     LEFT JOIN member_perks mp ON p.id = mp.perk_id AND mp.member_id = ?`,
    [memberId]
  );
}

async function claimPerk(memberId, perkId) {
  const perk = await sql.one('SELECT id FROM scent_perks WHERE id = ?', [perkId]);
  if (!perk) throw Object.assign(new Error('礼遇不存在'), { status: 404 });
  await sql.run('INSERT OR IGNORE INTO member_perks (member_id, perk_id) VALUES (?, ?)', [memberId, perkId]);
  return listPerks(memberId);
}

async function listOrders(memberId) {
  return sql.many('SELECT * FROM scent_orders WHERE member_id = ? ORDER BY placed_at DESC', [memberId]);
}

async function placeOrder(memberId, { pouch_ids, address_id }) {
  const items = await sql.many(
    `SELECT p.id, p.qty, f.title, f.volume, f.price_cents, f.bottle_tone
     FROM scent_pouch p JOIN fragrances f ON p.fragrance_id = f.id
     WHERE p.member_id = ? AND p.id IN (${(pouch_ids || []).map(() => '?').join(',') || 'NULL'})`,
    [memberId, ...(pouch_ids || [])]
  );
  if (!items.length) throw Object.assign(new Error('香袋为空'), { status: 400 });

  let shipTo = '';
  if (address_id) {
    const addr = await sql.one('SELECT * FROM shipping_places WHERE id = ? AND member_id = ?', [address_id, memberId]);
    if (addr) shipTo = `${addr.recipient} (${addr.mobile}) ${addr.region}${addr.city}${addr.street}`;
  }

  const created = [];
  for (const item of items) {
    const orderId = `SC${Date.now()}${Math.floor(Math.random() * 900 + 100)}`;
    const paid = centsToLabel(item.price_cents * item.qty);
    await sql.run(
      `INSERT INTO scent_orders (id, member_id, fragrance_title, volume_label, paid_label, qty, phase, ship_to, boutique_label, placed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))`,
      [orderId, memberId, item.title, item.volume, paid, item.qty, '待付款', shipTo, brand.storeLabel]
    );
    await sql.run('DELETE FROM scent_pouch WHERE id = ?', [item.id]);
    created.push({ id: orderId, title: item.title, paid_label: paid, phase: '待付款' });
  }
  return created;
}

async function toggleWish(memberId, fragranceId) {
  const exist = await sql.one(
    'SELECT 1 FROM member_wishes WHERE member_id = ? AND fragrance_id = ?',
    [memberId, fragranceId]
  );
  if (exist) {
    await sql.run('DELETE FROM member_wishes WHERE member_id = ? AND fragrance_id = ?', [memberId, fragranceId]);
    return { saved: false };
  }
  await sql.run('INSERT INTO member_wishes (member_id, fragrance_id) VALUES (?, ?)', [memberId, fragranceId]);
  return { saved: true };
}

async function listWishes(memberId) {
  const rows = await sql.many(
    `SELECT f.id, f.brand, f.title AS name, f.note_line AS note, f.volume AS ml, f.price_cents, f.bottle_tone AS tone, f.note_tag AS tag
     FROM member_wishes w JOIN fragrances f ON w.fragrance_id = f.id
     WHERE w.member_id = ?`,
    [memberId]
  );
  return rows.map((r) => ({ ...r, price: centsToLabel(r.price_cents) }));
}

module.exports = {
  pouchItems,
  addToPouch,
  updatePouchQty,
  clearPouchItem,
  listPlaces,
  savePlace,
  listPerks,
  claimPerk,
  listOrders,
  placeOrder,
  toggleWish,
  listWishes
};
