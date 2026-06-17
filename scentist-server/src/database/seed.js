const { hashSecret } = require('../infra/jwt');
const { sql } = require('../infra/sqlite');
const brand = require('../config/brand');
const defaultImages = require('../config/fragrance-images');

const NOTES = [
  { id: 1, label: '鸢尾脂粉', palette: 'linear-gradient(135deg, #f6dcdf, #e8c4c8)' },
  { id: 2, label: '木质琥珀', palette: 'linear-gradient(135deg, #ead0ad, #d4b896)' },
  { id: 3, label: '玫瑰麝香', palette: 'linear-gradient(135deg, #f0c4c8, #d8a0a8)' },
  { id: 4, label: '茶感柑橘', palette: 'linear-gradient(135deg, #e8dcc8, #c9b896)' },
  { id: 5, label: '清冷焚香', palette: 'linear-gradient(135deg, #ddd5cc, #b8a898)' },
  { id: 6, label: '柔雾白花', palette: 'linear-gradient(135deg, #f4e8ee, #dcc8d0)' }
];

const FRAGRANCES = [
  { id: 1001, brand: '香学家臻选', title: '暮玫瑰淡香精', note_line: '大马士革玫瑰 · 麝香 · 雪松', story: '柔雾玫瑰与贴肤麝香，适合安静晚间。', volume: '50ml', price_cents: 128000, note_tag: '玫瑰麝香', bottle_tone: 'rose', note_id: 3, badge: '编辑精选', is_editors_pick: 1 },
  { id: 1002, brand: '私人调香', title: '白檀雾语', note_line: '檀木 · 鸢尾 · 清冷焚香', story: '低温檀木与鸢尾粉感，克制而持久。', volume: '75ml', price_cents: 168000, note_tag: '木质琥珀', bottle_tone: 'gold', note_id: 2, badge: '编辑精选', is_editors_pick: 1 },
  { id: 1003, brand: '限定系列', title: '月白鸢尾', note_line: '鸢尾 · 米粉 · 白茶', story: '干净脂粉感，像月光落在奶油白绸缎。', volume: '30ml', price_cents: 98000, note_tag: '鸢尾脂粉', bottle_tone: 'rose', note_id: 1, badge: '新近抵达', is_fresh_arrival: 1 },
  { id: 1004, brand: '沙龙珍藏', title: '茶玫瑰', note_line: '乌龙茶 · 粉玫瑰 · 香柠', story: '茶香削弱甜度，玫瑰被处理得清透成熟。', volume: '50ml', price_cents: 116000, note_tag: '茶感柑橘', bottle_tone: 'gold', note_id: 4, badge: '新近抵达', is_fresh_arrival: 1 },
  { id: 1005, brand: '东方辑', title: '琥珀绒夜', note_line: '琥珀 · 香草豆 · 乳香', story: '香槟金质感的暖调琥珀，不厚重。', volume: '50ml', price_cents: 148000, note_tag: '木质琥珀', bottle_tone: 'gold', note_id: 2, badge: '新近抵达', is_fresh_arrival: 1 },
  { id: 1006, brand: '白日梦境', title: '雾粉晚香', note_line: '晚香玉 · 白麝香 · 粉胡椒', story: '白花被雾粉色滤镜柔化，精致通勤。', volume: '50ml', price_cents: 108000, note_tag: '柔雾白花', bottle_tone: 'rose', note_id: 6, badge: '' },
  { id: 1007, brand: '香学家臻选', title: '雪松焚香', note_line: '雪松 · 乳香 · 岩兰草', story: '清冽木质与微量焚香，像清晨山间的空气。', volume: '50ml', price_cents: 138000, note_tag: '清冷焚香', bottle_tone: 'gold', note_id: 5, badge: '推荐' },
  { id: 1008, brand: '奈奈私藏', title: '粉绒麝香', note_line: '绒麝香 · 天芥菜 · 香草', story: '贴肤的粉感麝香，像刚换上的羊绒围巾。', volume: '30ml', price_cents: 89000, note_tag: '玫瑰麝香', bottle_tone: 'rose', note_id: 3, badge: '热卖' },
  { id: 2001, brand: '限时臻享', title: '迷你试香 trio 套装', note_line: '玫瑰 · 檀木 · 鸢尾 各 2ml', story: '三支经典香调小样，入门试香首选。', volume: '3×2ml', price_cents: 19900, note_tag: '鸢尾脂粉', bottle_tone: 'rose', note_id: 1, badge: '限时', is_limited: 1, list_price_cents: 39900 },
  { id: 2002, brand: '奈奈私藏', title: '旅行装 · 暮玫瑰', note_line: '大马士革玫瑰 · 麝香 · 雪松', story: '正装同配方 10ml 便携装，差旅必备。', volume: '10ml', price_cents: 29900, note_tag: '玫瑰麝香', bottle_tone: 'rose', note_id: 3, badge: '限时', is_limited: 1, list_price_cents: 48000 },
  { id: 3001, brand: '香学家臻选', title: '典藏礼盒 · 双支装', note_line: '暮玫瑰 + 白檀雾语 各 30ml', story: '奈奈精选双支礼盒，玫瑰与檀木的经典组合。', volume: '2×30ml', price_cents: 268000, note_tag: '玫瑰麝香', bottle_tone: 'rose', note_id: 3, badge: '爆款' },
  { id: 3002, brand: '沙龙珍藏', title: '全香调探索套装', note_line: '六香调 各 2ml 试香', story: '一次体验香学家六大香调性格。', volume: '6×2ml', price_cents: 39900, note_tag: '鸢尾脂粉', bottle_tone: 'gold', note_id: 1, badge: '人气' }
];

const PERKS = [
  { id: 'p1', label: '¥120 会员香氛礼遇', amount_cents: 12000, min_spend_cents: 80000, valid_until: '2026-12-31' },
  { id: 'p2', label: '¥50 试香专属券', amount_cents: 5000, min_spend_cents: 29900, valid_until: '2026-09-30' },
  { id: 'p3', label: '¥200 沙龙线满减券', amount_cents: 20000, min_spend_cents: 150000, valid_until: '2026-08-15' }
];

const SLIDES = [
  { rank_no: 1, chip: '奈奈臻选', headline: '暮玫瑰 · 为安静而笃定的夜晚', subline: '玫瑰不甜，檀木不重', wash: 'linear-gradient(135deg, #f6dcdf, #ead0ad)', link_kind: 'fragrance', link_ref: 1001 },
  { rank_no: 2, chip: '试香入门', headline: '迷你试香 trio 套装', subline: '三支经典香调，从小样开始', wash: 'linear-gradient(135deg, #f4e8ee, #e8dcc8)', link_kind: 'fragrance', link_ref: 2001 },
  { rank_no: 3, chip: '香调地图', headline: '按气味性格探索', subline: '鸢尾脂粉 · 木质琥珀 · 玫瑰麝香', wash: 'linear-gradient(135deg, #ddd5cc, #f0c4c8)', link_kind: 'note', link_ref: 1 }
];

const VOICES = [
  { fragrance_id: 1001, alias: 'l***8', stars: 5, body: '玫瑰不甜，麝香贴肤，晚间喷两泵刚刚好。', volume_label: '50ml' },
  { fragrance_id: 1002, alias: 'm***3', stars: 5, body: '檀木很克制，鸢尾粉感高级，持香一整天。', volume_label: '75ml' }
];

const SHOWCASE_DEFAULTS = {
  featured: {
    eyebrow: '今日香气档案',
    title: '为安静而笃定的夜晚留香',
    desc: '玫瑰不甜，檀木不重。克制、柔雾、贴近肌肤。',
    tone: 'rose',
    fragrance_id: 1001
  },
  limited_ids: [2001, 2002],
  spotlight_ids: [3001, 3002, 1001, 1006],
  editor_ids: [1001, 1002],
  arrival_ids: [1003, 1004, 1005]
};

async function seedIfEmpty() {
  const noteCount = await sql.one('SELECT COUNT(*) AS n FROM scent_notes');
  if (noteCount.n > 0) return;

  console.log('[seed] populating Scentist catalog…');

  for (const n of NOTES) {
    await sql.run('INSERT INTO scent_notes (id, label, palette) VALUES (?, ?, ?)', [n.id, n.label, n.palette]);
  }

  for (const f of FRAGRANCES) {
    const imageUrl = f.image_url || defaultImages[(f.id - 1001) % defaultImages.length] || defaultImages[0];
    await sql.run(
      `INSERT INTO fragrances (
        id, brand, title, note_line, story, volume, price_cents, note_tag, bottle_tone,
        note_id, badge, is_limited, is_editors_pick, is_fresh_arrival, list_price_cents, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        f.id, f.brand, f.title, f.note_line, f.story, f.volume, f.price_cents, f.note_tag,
        f.bottle_tone, f.note_id, f.badge || '', f.is_limited || 0, f.is_editors_pick || 0,
        f.is_fresh_arrival || 0, f.list_price_cents || null, imageUrl
      ]
    );
  }

  for (const p of PERKS) {
    await sql.run(
      'INSERT INTO scent_perks (id, label, amount_cents, min_spend_cents, valid_until) VALUES (?, ?, ?, ?, ?)',
      [p.id, p.label, p.amount_cents, p.min_spend_cents, p.valid_until]
    );
  }

  for (const s of SLIDES) {
    await sql.run(
      `INSERT INTO showcase_slides (rank_no, chip, headline, subline, wash, link_kind, link_ref, live)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [s.rank_no, s.chip, s.headline, s.subline, s.wash, s.link_kind, s.link_ref]
    );
  }

  for (const v of VOICES) {
    await sql.run(
      'INSERT INTO fragrance_voices (fragrance_id, alias, stars, body, volume_label) VALUES (?, ?, ?, ?, ?)',
      [v.fragrance_id, v.alias, v.stars, v.body, v.volume_label]
    );
  }

  await sql.run('INSERT INTO studio_kv (key, value) VALUES (?, ?)', ['showcase_layout', JSON.stringify(SHOWCASE_DEFAULTS)]);
  const experience = require('../modules/experience/experience.service');
  await sql.run('INSERT INTO studio_kv (key, value) VALUES (?, ?)', [
    'trial_subscription',
    JSON.stringify(experience.SUBSCRIPTION_DEFAULT)
  ]);
  await sql.run('INSERT INTO studio_kv (key, value) VALUES (?, ?)', [
    'advisor_plan',
    JSON.stringify(experience.ADVISOR_DEFAULT)
  ]);
  await sql.run('INSERT INTO studio_kv (key, value) VALUES (?, ?)', ['brand_profile', JSON.stringify({
    brandName: brand.name,
    brandSubtitle: brand.subtitle,
    storeName: brand.storeLabel,
    guaranteeTags: brand.guaranteeTags,
    memberPerkAmount: brand.memberPerkAmount,
    chatWelcome: brand.chatWelcome,
    chatQuickQuestions: brand.chatQuickQuestions
  })]);

  const opHash = hashSecret('admin123');
  await sql.run(
    'INSERT OR IGNORE INTO studio_operators (id, username, secret_hash) VALUES (1, ?, ?)',
    ['admin', opHash]
  );

  console.log('[seed] done — studio login: admin / admin123');
}

module.exports = { seedIfEmpty, SHOWCASE_DEFAULTS };
