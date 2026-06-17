const { sql } = require('../../infra/sqlite');

function centsToLabel(cents) {
  const yuan = Math.round(cents) / 100;
  return `¥ ${yuan.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`;
}

function mapFragrance(row) {
  if (!row) return null;
  return {
    id: row.id,
    brand: row.brand,
    name: row.title,
    note: row.note_line,
    desc: row.story,
    ml: row.volume,
    price: centsToLabel(row.price_cents),
    price_cents: row.price_cents,
    tag: row.note_tag,
    tone: row.bottle_tone,
    note_id: row.note_id,
    badge: row.badge,
    is_limited: !!row.is_limited,
    is_editors_pick: !!row.is_editors_pick,
    is_fresh_arrival: !!row.is_fresh_arrival,
    list_price: row.list_price_cents ? centsToLabel(row.list_price_cents) : null,
    image: row.image_url || '',
    image_url: row.image_url || ''
  };
}

async function listNotes() {
  return sql.many('SELECT id, label, palette FROM scent_notes ORDER BY id');
}

async function listFragrances(filters = {}) {
  let stmt = 'SELECT * FROM fragrances WHERE 1=1';
  const params = [];

  if (filters.note_id) {
    const note = await sql.one('SELECT label FROM scent_notes WHERE id = ?', [filters.note_id]);
    if (note?.label) {
      stmt += ' AND (note_id = ? OR note_tag = ?)';
      params.push(filters.note_id, note.label);
    } else {
      stmt += ' AND note_id = ?';
      params.push(filters.note_id);
    }
  }
  if (filters.tag) {
    stmt += ' AND note_tag = ?';
    params.push(filters.tag);
  }
  if (filters.limited) {
    stmt += ' AND is_limited = 1';
  }
  if (filters.q) {
    const term = `%${filters.q}%`;
    stmt += ' AND (title LIKE ? OR brand LIKE ? OR note_line LIKE ? OR story LIKE ? OR note_tag LIKE ?)';
    params.push(term, term, term, term, term);
  }

  stmt += ' ORDER BY id ASC';
  const rows = await sql.many(stmt, params);
  return rows.map(mapFragrance);
}

async function getFragrance(id) {
  const row = await sql.one('SELECT * FROM fragrances WHERE id = ?', [id]);
  if (!row) return null;

  const voices = await sql.many(
    `SELECT alias AS username, stars AS rating, body AS content, volume_label AS spec, voiced_at AS created_at
     FROM fragrance_voices WHERE fragrance_id = ? ORDER BY id DESC LIMIT 20`,
    [id]
  );
  const stats = await sql.one(
    'SELECT COUNT(*) AS count, ROUND(COALESCE(AVG(stars), 5) / 5.0 * 100, 1) AS good_rate FROM fragrance_voices WHERE fragrance_id = ?',
    [id]
  );

  return {
    ...mapFragrance(row),
    voices,
    reviews: voices.map((v) => ({
      username: v.username,
      rating: v.rating,
      content: v.content,
      spec: v.spec,
      created_at: v.created_at
    })),
    reviewCount: stats?.count || 0,
    goodRate: stats?.good_rate ?? 100
  };
}

async function findByIds(ids) {
  if (!ids.length) return [];
  const placeholders = ids.map(() => '?').join(',');
  const rows = await sql.many(`SELECT * FROM fragrances WHERE id IN (${placeholders})`, ids);
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows
    .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99))
    .map(mapFragrance);
}

async function listFlagged(column) {
  const allowed = {
    is_editors_pick: 'is_editors_pick',
    is_fresh_arrival: 'is_fresh_arrival',
    is_limited: 'is_limited'
  };
  const field = allowed[column];
  if (!field) return [];
  const rows = await sql.many(`SELECT * FROM fragrances WHERE ${field} = 1 ORDER BY id ASC`);
  return rows.map(mapFragrance);
}

function orderByIds(items, ids) {
  if (!items.length) return items;
  if (!ids?.length) return items;
  const order = new Map(ids.map((id, index) => [Number(id), index]));
  return [...items].sort((a, b) => {
    const ai = order.has(a.id) ? order.get(a.id) : 10000 + a.id;
    const bi = order.has(b.id) ? order.get(b.id) : 10000 + b.id;
    return ai - bi;
  });
}

module.exports = {
  centsToLabel,
  mapFragrance,
  listNotes,
  listFragrances,
  getFragrance,
  findByIds,
  listFlagged,
  orderByIds
};
