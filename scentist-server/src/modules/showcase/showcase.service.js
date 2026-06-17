const { sql } = require('../../infra/sqlite');
const repo = require('../fragrance/fragrance.repo');
const { SHOWCASE_DEFAULTS } = require('../../database/seed');
const brand = require('../../config/brand');

async function readLayout() {
  const row = await sql.one("SELECT value FROM studio_kv WHERE key = 'showcase_layout'");
  if (!row) return { ...SHOWCASE_DEFAULTS };
  try {
    return { ...SHOWCASE_DEFAULTS, ...JSON.parse(row.value) };
  } catch {
    return { ...SHOWCASE_DEFAULTS };
  }
}

async function publicShowcase() {
  const layout = await readLayout();
  const slides = await sql.many(
    'SELECT id, rank_no, chip, headline, subline, wash, link_kind, link_ref FROM showcase_slides WHERE live = 1 ORDER BY rank_no ASC'
  );
  const notes = await repo.listNotes();

  const [limitedFlagged, spotlight, editorFlagged, arrivalFlagged] = await Promise.all([
    repo.listFlagged('is_limited'),
    repo.findByIds(layout.spotlight_ids || []),
    repo.listFlagged('is_editors_pick'),
    repo.listFlagged('is_fresh_arrival')
  ]);

  const editors = editorFlagged.length
    ? repo.orderByIds(editorFlagged, layout.editor_ids)
    : await repo.findByIds(layout.editor_ids || []);
  const arrivals = arrivalFlagged.length
    ? repo.orderByIds(arrivalFlagged, layout.arrival_ids)
    : await repo.findByIds(layout.arrival_ids || []);
  const limited = limitedFlagged.length
    ? repo.orderByIds(limitedFlagged, layout.limited_ids)
    : await repo.findByIds(layout.limited_ids || []);

  let featuredFragrance = null;
  if (layout.featured?.fragrance_id) {
    featuredFragrance = await repo.getFragrance(layout.featured.fragrance_id);
  }

  return {
    slides,
    featured: { ...layout.featured, fragrance: featuredFragrance },
    scent_notes: notes.map((n) => n.label),
    limited,
    spotlight,
    editors_pick: editors,
    fresh_arrivals: arrivals,
    server_time: new Date().toISOString()
  };
}

async function studioLayout() {
  const layout = await readLayout();
  const slides = await sql.many('SELECT * FROM showcase_slides ORDER BY rank_no ASC');
  return { layout, slides };
}

async function saveLayout(body) {
  const current = await readLayout();
  const next = { ...current, ...body };
  await sql.run(
    "INSERT OR REPLACE INTO studio_kv (key, value) VALUES ('showcase_layout', ?)",
    [JSON.stringify(next)]
  );
  return next;
}

module.exports = { publicShowcase, studioLayout, saveLayout };
