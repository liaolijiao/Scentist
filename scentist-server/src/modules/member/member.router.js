const express = require('express');
const svc = require('./member.service');

const router = express.Router();

router.post('/join', async (req, res) => {
  try {
    const data = await svc.register(req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message, code: err.code, reason: err.reason });
  }
});

router.post('/sign-in', async (req, res) => {
  try {
    const data = await svc.login(req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message, code: err.code, reason: err.reason });
  }
});

router.get('/brand', async (_req, res) => {
  try {
    const data = await svc.publicBrandProfile();
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/advisor/reply', async (req, res) => {
  try {
    const answer = svc.matchAdvisorReply(req.body.question);
    res.json({ ok: true, data: { answer } });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
