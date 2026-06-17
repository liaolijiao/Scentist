const express = require('express');
const { guardStudio } = require('../../middleware/guards');
const studio = require('./studio.service');

const router = express.Router();

router.post('/sign-in', async (req, res) => {
  try {
    const data = await studio.studioLogin(req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.use(guardStudio);

router.get('/overview', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.overview() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/fragrances', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allFragrances() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/fragrances', async (req, res) => {
  try {
    res.json({ ok: true, data: await studio.upsertFragrance(req.body) });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.delete('/fragrances/:id', async (req, res) => {
  try {
    await studio.removeFragrance(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/members', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allMembers() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/orders', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allOrders() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.patch('/orders/:id', async (req, res) => {
  try {
    const data = await studio.advanceOrder(req.params.id, req.body.phase);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/members/:id/trial', async (req, res) => {
  try {
    const data = await studio.grantTrialCredit(req.params.id, req.body);
    res.json({ ok: true, data, message: '已记入试香档案' });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.post('/members/:id/recharge', async (req, res) => {
  try {
    const data = await studio.rechargeMember(req.params.id, req.body.amount);
    res.json({ ok: true, data, message: `已充值 ¥${parseFloat(req.body.amount).toFixed(2)}` });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.patch('/members/:id/status', async (req, res) => {
  try {
    const data = await studio.setMemberStatus(req.params.id, req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/perks', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allPerks() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/perks', async (req, res) => {
  try {
    res.json({ ok: true, data: await studio.upsertPerk(req.body) });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.delete('/perks/:id', async (req, res) => {
  try {
    await studio.removePerk(req.params.id);
    res.json({ ok: true, data: await studio.allPerks() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/after-sales', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allAfterSales() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.patch('/after-sales/:id', async (req, res) => {
  try {
    const data = await studio.updateAfterSale(req.params.id, req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/notes', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.allNotes() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/notes', async (req, res) => {
  try {
    res.json({ ok: true, data: await studio.upsertNote(req.body) });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.delete('/notes/:id', async (req, res) => {
  try {
    await studio.removeNote(req.params.id);
    res.json({ ok: true, data: await studio.allNotes() });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/showcase', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.studioLayout() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.put('/showcase', async (req, res) => {
  try {
    const data = await studio.saveLayout(req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/subscription', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.studioSubscription() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.put('/subscription', async (req, res) => {
  try {
    res.json({ ok: true, data: await studio.saveSubscription(req.body) });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/advisor', async (_req, res) => {
  try {
    res.json({ ok: true, data: await studio.studioAdvisorPlan() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.put('/advisor', async (req, res) => {
  try {
    res.json({ ok: true, data: await studio.saveAdvisorPlan(req.body) });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
