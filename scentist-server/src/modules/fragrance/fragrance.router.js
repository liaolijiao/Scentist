const express = require('express');
const repo = require('./fragrance.repo');

const router = express.Router();

router.get('/notes', async (req, res) => {
  try {
    const notes = await repo.listNotes();
    res.json({ ok: true, data: notes });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/fragrances', async (req, res) => {
  try {
    const data = await repo.listFragrances({
      note_id: req.query.note_id,
      tag: req.query.tag,
      limited: req.query.limited === '1' || req.query.limited === 'true',
      q: req.query.q
    });
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/fragrances/:id', async (req, res) => {
  try {
    const item = await repo.getFragrance(req.params.id);
    if (!item) return res.status(404).json({ ok: false, error: '未找到该香氛' });
    res.json({ ok: true, data: item });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
