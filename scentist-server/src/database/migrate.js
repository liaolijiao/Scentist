const { sql } = require('../infra/sqlite');

async function migrate() {
  await sql.run('PRAGMA foreign_keys = ON');

  await sql.batch(`
    CREATE TABLE IF NOT EXISTS scent_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL UNIQUE,
      palette TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS fragrances (
      id INTEGER PRIMARY KEY,
      brand TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      note_line TEXT NOT NULL DEFAULT '',
      story TEXT NOT NULL DEFAULT '',
      volume TEXT NOT NULL DEFAULT '',
      price_cents INTEGER NOT NULL,
      note_tag TEXT NOT NULL DEFAULT '',
      bottle_tone TEXT NOT NULL DEFAULT 'rose',
      note_id INTEGER,
      badge TEXT NOT NULL DEFAULT '',
      is_limited INTEGER NOT NULL DEFAULT 0,
      is_editors_pick INTEGER NOT NULL DEFAULT 0,
      is_fresh_arrival INTEGER NOT NULL DEFAULT 0,
      list_price_cents INTEGER,
      image_url TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (note_id) REFERENCES scent_notes (id)
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      secret_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      wallet_cents INTEGER NOT NULL DEFAULT 0,
      trial_count INTEGER NOT NULL DEFAULT 0,
      avatar_url TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      frozen INTEGER NOT NULL DEFAULT 0,
      freeze_reason TEXT NOT NULL DEFAULT '',
      joined_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS studio_operators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      secret_hash TEXT NOT NULL,
      joined_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS scent_pouch (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      fragrance_id INTEGER NOT NULL,
      volume_label TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      selected INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
      FOREIGN KEY (fragrance_id) REFERENCES fragrances (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS shipping_places (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      recipient TEXT NOT NULL,
      mobile TEXT NOT NULL,
      region TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      street TEXT NOT NULL,
      is_primary INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS scent_perks (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      min_spend_cents INTEGER NOT NULL DEFAULT 0,
      valid_until TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS member_perks (
      member_id INTEGER NOT NULL,
      perk_id TEXT NOT NULL,
      claimed_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      PRIMARY KEY (member_id, perk_id),
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
      FOREIGN KEY (perk_id) REFERENCES scent_perks (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS member_wishes (
      member_id INTEGER NOT NULL,
      fragrance_id INTEGER NOT NULL,
      saved_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      PRIMARY KEY (member_id, fragrance_id),
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
      FOREIGN KEY (fragrance_id) REFERENCES fragrances (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS scent_orders (
      id TEXT PRIMARY KEY,
      member_id INTEGER NOT NULL,
      fragrance_title TEXT NOT NULL,
      volume_label TEXT NOT NULL,
      paid_label TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      phase TEXT NOT NULL,
      ship_to TEXT NOT NULL DEFAULT '',
      boutique_label TEXT NOT NULL DEFAULT '',
      placed_at TEXT NOT NULL,
      fragrance_id INTEGER,
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
      FOREIGN KEY (fragrance_id) REFERENCES fragrances (id)
    );

    CREATE TABLE IF NOT EXISTS care_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id INTEGER NOT NULL,
      order_ref TEXT NOT NULL,
      item_title TEXT NOT NULL DEFAULT '',
      item_volume TEXT NOT NULL DEFAULT '',
      item_paid TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL DEFAULT '',
      phase TEXT NOT NULL DEFAULT '处理中',
      studio_reply TEXT NOT NULL DEFAULT '',
      opened_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS fragrance_voices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fragrance_id INTEGER NOT NULL,
      member_id INTEGER,
      order_ref TEXT NOT NULL DEFAULT '',
      alias TEXT NOT NULL,
      stars INTEGER NOT NULL DEFAULT 5,
      body TEXT NOT NULL,
      volume_label TEXT NOT NULL DEFAULT '',
      voiced_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (fragrance_id) REFERENCES fragrances (id) ON DELETE CASCADE,
      FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS showcase_slides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rank_no INTEGER NOT NULL DEFAULT 0,
      chip TEXT NOT NULL DEFAULT '',
      headline TEXT NOT NULL,
      subline TEXT NOT NULL DEFAULT '',
      wash TEXT NOT NULL DEFAULT '',
      link_kind TEXT NOT NULL DEFAULT 'none',
      link_ref INTEGER,
      live INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS studio_kv (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const cols = await sql.many('PRAGMA table_info(fragrances)');
  if (!cols.some((c) => c.name === 'image_url')) {
    await sql.run("ALTER TABLE fragrances ADD COLUMN image_url TEXT NOT NULL DEFAULT ''");
  }

  const defaultImages = require('../config/fragrance-images');
  const emptyRows = await sql.many("SELECT id FROM fragrances WHERE image_url = '' OR image_url IS NULL ORDER BY id");
  for (let i = 0; i < emptyRows.length; i++) {
    await sql.run('UPDATE fragrances SET image_url = ? WHERE id = ?', [
      defaultImages[i % defaultImages.length],
      emptyRows[i].id
    ]);
  }

  const notes = await sql.many('SELECT id, label FROM scent_notes');
  const noteByLabel = new Map(notes.map((n) => [n.label, n.id]));
  const missingNoteId = await sql.many("SELECT id, note_tag FROM fragrances WHERE (note_id IS NULL OR note_id = '') AND note_tag != ''");
  for (const row of missingNoteId) {
    const noteId = noteByLabel.get(row.note_tag);
    if (noteId) {
      await sql.run('UPDATE fragrances SET note_id = ? WHERE id = ?', [noteId, row.id]);
    }
  }

  const orderCols = await sql.many('PRAGMA table_info(scent_orders)');
  if (!orderCols.some((c) => c.name === 'fragrance_id')) {
    await sql.run('ALTER TABLE scent_orders ADD COLUMN fragrance_id INTEGER');
  }

  const voiceCols = await sql.many('PRAGMA table_info(fragrance_voices)');
  if (!voiceCols.some((c) => c.name === 'member_id')) {
    await sql.run('ALTER TABLE fragrance_voices ADD COLUMN member_id INTEGER');
  }
  if (!voiceCols.some((c) => c.name === 'order_ref')) {
    await sql.run("ALTER TABLE fragrance_voices ADD COLUMN order_ref TEXT NOT NULL DEFAULT ''");
  }

  const ordersMissingFrag = await sql.many(
    'SELECT id, fragrance_title FROM scent_orders WHERE fragrance_id IS NULL OR fragrance_id = \'\''
  );
  for (const order of ordersMissingFrag) {
    const frag = await sql.one('SELECT id FROM fragrances WHERE title = ? LIMIT 1', [order.fragrance_title]);
    if (frag) {
      await sql.run('UPDATE scent_orders SET fragrance_id = ? WHERE id = ?', [frag.id, order.id]);
    }
  }

  await dropMemberScentPointsIfPresent();
}

async function dropMemberScentPointsIfPresent() {
  const cols = await sql.many('PRAGMA table_info(members)');
  if (!cols.some((c) => c.name === 'scent_points')) return;

  await sql.run('PRAGMA foreign_keys = OFF');
  try {
    await sql.batch(`
      CREATE TABLE IF NOT EXISTS members__next (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        secret_hash TEXT NOT NULL,
        display_name TEXT NOT NULL,
        wallet_cents INTEGER NOT NULL DEFAULT 0,
        trial_count INTEGER NOT NULL DEFAULT 0,
        avatar_url TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        frozen INTEGER NOT NULL DEFAULT 0,
        freeze_reason TEXT NOT NULL DEFAULT '',
        joined_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
    `);
    await sql.run(`
      INSERT INTO members__next (
        id, username, secret_hash, display_name, wallet_cents, trial_count,
        avatar_url, phone, frozen, freeze_reason, joined_at
      )
      SELECT
        id, username, secret_hash, display_name, wallet_cents, trial_count,
        avatar_url, phone, frozen, freeze_reason, joined_at
      FROM members
    `);
    await sql.run('DROP TABLE members');
    await sql.run('ALTER TABLE members__next RENAME TO members');
  } finally {
    await sql.run('PRAGMA foreign_keys = ON');
  }
}

module.exports = { migrate };
