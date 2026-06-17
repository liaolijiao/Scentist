const express = require('express');
const showcase = require('./showcase.service');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const data = await showcase.publicShowcase();
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
