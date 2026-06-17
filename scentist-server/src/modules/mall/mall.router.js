const express = require('express');
const { guardMember } = require('../../middleware/guards');
const memberSvc = require('../member/member.service');
const mall = require('./mall.service');
const experience = require('../experience/experience.service');
const repo = require('../fragrance/fragrance.repo');
const { avatarUpload, publicAvatarUrl } = require('../../infra/uploads');

const router = express.Router();

function sendOk(res, data, message) {
  res.json(message ? { success: true, data, message } : { success: true, data });
}

function sendErr(res, err) {
  res.status(err.status || 500).json({
    success: false,
    message: err.message,
    code: err.code,
    disabled_reason: err.reason
  });
}

router.post('/auth/login', async (req, res) => {
  try {
    const data = await memberSvc.login(req.body);
    sendOk(res, {
      token: data.token,
      user: { id: data.member.id, username: data.member.username, nickname: data.member.display_name }
    });
  } catch (err) {
    if (err.code === 'FROZEN') err.code = 'USER_DISABLED';
    sendErr(res, err);
  }
});

router.post('/auth/register', async (req, res) => {
  try {
    const { username, password, nickname } = req.body;
    const data = await memberSvc.register({ username, password, display_name: nickname });
    sendOk(res, {
      token: data.token,
      user: { id: data.member.id, username: data.member.username, nickname: data.member.display_name }
    });
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/config', async (_req, res) => {
  try {
    sendOk(res, await memberSvc.publicBrandProfile());
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/chat/reply', async (req, res) => {
  try {
    const config = await memberSvc.publicBrandProfile();
    sendOk(res, { answer: memberSvc.matchAdvisorReply(req.body.question, config) });
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/home', async (_req, res) => {
  try {
    sendOk(res, await mall.getHomePayload());
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/subscription', async (_req, res) => {
  try {
    sendOk(res, await experience.publicSubscription());
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/advisor/plan', async (_req, res) => {
  try {
    sendOk(res, await experience.publicAdvisorPlan());
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/categories', async (_req, res) => {
  try {
    sendOk(res, await repo.listNotes());
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/products', async (req, res) => {
  try {
    const data = await repo.listFragrances({
      note_id: req.query.category_id || req.query.note_id,
      tag: req.query.tag,
      q: req.query.q,
      limited: req.query.is_flash === '1' || req.query.is_flash === 'true'
    });
    sendOk(res, data);
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/products/:id', async (req, res) => {
  try {
    const item = await repo.getFragrance(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: '商品未找到' });
    sendOk(res, item);
  } catch (err) {
    sendErr(res, err);
  }
});

const USER_PREFIXES = ['/profile', '/favorites', '/cart', '/addresses', '/coupons', '/orders', '/after-sales', '/reviews'];
router.use((req, res, next) => {
  const path = req.path || '';
  if (!USER_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return next();
  return guardMember(req, res, next);
});

router.get('/profile', async (req, res) => {
  try {
    sendOk(res, await mall.getProfile(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.put('/profile', async (req, res) => {
  try {
    sendOk(res, await mall.updateProfile(req.member.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/profile/avatar', (req, res, next) => {
  avatarUpload.single('avatar')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        sendErr(res, Object.assign(new Error('头像文件过大，请换一张较小的图片'), { status: 413 }));
        return;
      }
      sendErr(res, Object.assign(err, { status: err.status || 400 }));
      return;
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: '请选择头像图片' });
    }
    const avatar = publicAvatarUrl(req, req.file.filename);
    sendOk(res, await mall.updateProfile(req.member.id, { avatar }), '头像更新成功');
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/profile/recharge', async (req, res) => {
  try {
    sendOk(res, await mall.recharge(req.member.id, req.body.amount));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/favorites', async (req, res) => {
  try {
    sendOk(res, await mall.fetchFavorites(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/favorites/toggle', async (req, res) => {
  try {
    sendOk(res, await mall.toggleFavorite(req.member.id, req.body.product_id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/cart', async (req, res) => {
  try {
    sendOk(res, await mall.fetchCart(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/cart/add', async (req, res) => {
  try {
    sendOk(res, await mall.addCart(req.member.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/cart/update', async (req, res) => {
  try {
    sendOk(res, await mall.updateCart(req.member.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/cart/delete', async (req, res) => {
  try {
    sendOk(res, await mall.deleteCart(req.member.id, req.body.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/cart/clear', async (req, res) => {
  try {
    sendOk(res, await mall.clearCart(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/addresses', async (req, res) => {
  try {
    sendOk(res, await mall.fetchAddresses(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/addresses', async (req, res) => {
  try {
    sendOk(res, await mall.addAddress(req.member.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.put('/addresses/:id', async (req, res) => {
  try {
    sendOk(res, await mall.updateAddress(req.member.id, req.params.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.put('/addresses/:id/default', async (req, res) => {
  try {
    sendOk(res, await mall.setDefaultAddress(req.member.id, req.params.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.delete('/addresses/:id', async (req, res) => {
  try {
    sendOk(res, await mall.deleteAddress(req.member.id, req.params.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/coupons', async (req, res) => {
  try {
    sendOk(res, await mall.fetchCoupons(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/coupons/claim', async (req, res) => {
  try {
    sendOk(res, await mall.claimCoupon(req.member.id, req.body.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/orders', async (req, res) => {
  try {
    sendOk(res, await mall.fetchOrders(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/orders/checkout', async (req, res) => {
  try {
    sendOk(res, await mall.checkout(req.member.id, req.body));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/orders/:id/pay', async (req, res) => {
  try {
    sendOk(res, await mall.payOrder(req.member.id, req.params.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/orders/:id/cancel', async (req, res) => {
  try {
    sendOk(res, await mall.cancelOrder(req.member.id, req.params.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/orders/:id/receive', async (req, res) => {
  try {
    sendOk(res, await mall.receiveOrder(req.member.id, req.params.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/after-sales', async (req, res) => {
  try {
    sendOk(res, await mall.fetchAfterSales(req.member.id));
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/after-sales', async (req, res) => {
  try {
    const data = await mall.createAfterSale(req.member.id, req.body);
    sendOk(res, data, '售后申请已提交');
  } catch (err) {
    sendErr(res, err);
  }
});

router.get('/reviews/status', async (req, res) => {
  try {
    sendOk(
      res,
      await mall.reviewStatus(req.member.id, {
        order_id: req.query.order_id,
        product_id: req.query.product_id
      })
    );
  } catch (err) {
    sendErr(res, err);
  }
});

router.post('/reviews', async (req, res) => {
  try {
    const data = await mall.submitReview(req.member.id, req.body);
    sendOk(res, data, '香评发布成功');
  } catch (err) {
    sendErr(res, err);
  }
});

module.exports = router;
