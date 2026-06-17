const express = require('express');
const { guardMember } = require('../../middleware/guards');
const memberSvc = require('../member/member.service');
const boutique = require('./boutique.service');

const router = express.Router();
router.use(guardMember);

router.get('/me', async (req, res) => {
  try {
    const data = await memberSvc.loadProfile(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.patch('/me', async (req, res) => {
  try {
    const data = await memberSvc.updateProfile(req.member.id, req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/pouch', async (req, res) => {
  try {
    const data = await boutique.pouchItems(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/pouch', async (req, res) => {
  try {
    const data = await boutique.addToPouch(req.member.id, req.body.fragrance_id, req.body.volume, req.body.qty);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.patch('/pouch/:id', async (req, res) => {
  try {
    const data = await boutique.updatePouchQty(req.member.id, req.params.id, req.body.qty);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.delete('/pouch/:id', async (req, res) => {
  try {
    const data = await boutique.clearPouchItem(req.member.id, req.params.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/places', async (req, res) => {
  try {
    const data = await boutique.listPlaces(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/places', async (req, res) => {
  try {
    const data = await boutique.savePlace(req.member.id, req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/perks', async (req, res) => {
  try {
    const data = await boutique.listPerks(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/perks/:id/claim', async (req, res) => {
  try {
    const data = await boutique.claimPerk(req.member.id, req.params.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const data = await boutique.listOrders(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/orders', async (req, res) => {
  try {
    const data = await boutique.placeOrder(req.member.id, req.body);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(err.status || 500).json({ ok: false, error: err.message });
  }
});

router.get('/wishes', async (req, res) => {
  try {
    const data = await boutique.listWishes(req.member.id);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/wishes/:fragranceId', async (req, res) => {
  try {
    const data = await boutique.toggleWish(req.member.id, req.params.fragranceId);
    res.json({ ok: true, data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
