import { reactive } from 'vue';
import { request, API_BASE } from '../utils/request.js';
import { authStore, getToken } from './auth.js';

export const profileStore = reactive({
  addresses: [],
  coupons: [],
  orders: [],
  afterSales: []
});

function mapAddresses(list) {
  profileStore.addresses = (list || []).map((addr) => ({
    ...addr,
    isDefault: addr.is_default === 1 || addr.isDefault === true
  }));
}

function mapCoupons(list) {
  profileStore.coupons = (list || []).map((c) => ({
    ...c,
    claimed: c.claimed === 1 || c.claimed === true
  }));
}

export function nickname() {
  return authStore.user?.nickname || '未登录';
}

export function claimedCouponsCount() {
  const fromProfile = authStore.user?.coupon_count;
  if (fromProfile !== undefined && fromProfile !== null) {
    return Number(fromProfile);
  }
  return profileStore.coupons.filter((x) => x.claimed).length;
}

export function pendingPayCount() {
  return profileStore.orders.filter((o) => o.status === '待付款').length;
}

export function pendingSendCount() {
  return profileStore.orders.filter((o) => o.status === '待发货').length;
}

export function pendingReceiveCount() {
  return profileStore.orders.filter((o) => o.status === '待收货').length;
}

export function pendingAfterSalesCount() {
  return profileStore.afterSales.filter((a) => a.status === '处理中').length;
}

export async function loadProfileBundle() {
  const [profile, addresses, coupons, orders, afterSales] = await Promise.all([
    request({ url: '/profile' }),
    request({ url: '/addresses' }),
    request({ url: '/coupons' }),
    request({ url: '/orders' }),
    request({ url: '/after-sales' })
  ]);
  if (authStore.user) {
    authStore.user = { ...authStore.user, ...profile };
    uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  }
  mapAddresses(addresses);
  mapCoupons(coupons);
  profileStore.orders = orders || [];
  profileStore.afterSales = afterSales || [];
}

export async function loadAfterSales() {
  const data = await request({ url: '/after-sales' });
  profileStore.afterSales = data || [];
  return profileStore.afterSales;
}

export async function applyAfterSales(orderId, reason) {
  const data = await request({
    url: '/after-sales',
    method: 'POST',
    data: { order_id: orderId, reason }
  });
  profileStore.afterSales = data || [];
  return profileStore.afterSales;
}

export async function updateNickname(nicknameValue) {
  return updateProfile({ nickname: nicknameValue });
}

export async function uploadAvatar(filePath) {
  const token = getToken();
  const user =
    typeof fetch === 'function' && filePath.startsWith('blob:')
      ? await uploadAvatarViaFetch(filePath, token)
      : await uploadAvatarViaUni(filePath, token);
  authStore.user = { ...authStore.user, ...user };
  uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  return user;
}

async function uploadAvatarViaFetch(filePath, token) {
  const blob = await fetch(filePath).then((res) => res.blob());
  const form = new FormData();
  form.append('avatar', blob, 'avatar.jpg');
  const response = await fetch(`${API_BASE}/profile/avatar`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form
  });
  const body = await response.json().catch(() => ({}));
  if (response.ok && body.success) return body.data;
  uni.showToast({ title: body.message || '头像上传失败', icon: 'none' });
  throw new Error(body.message || '头像上传失败');
}

function uploadAvatarViaUni(filePath, token) {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `${API_BASE}/profile/avatar`,
      filePath,
      name: 'avatar',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      success: (res) => {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (e) {
          reject(new Error('头像上传失败'));
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body.success) {
          resolve(body.data);
          return;
        }
        uni.showToast({ title: body.message || '头像上传失败', icon: 'none' });
        reject(new Error(body.message || '头像上传失败'));
      },
      fail: (err) => {
        uni.showToast({ title: '头像上传失败', icon: 'none' });
        reject(err);
      }
    });
  });
}

export async function updateProfile({ nickname, avatar, phone } = {}) {
  const payload = {};
  if (nickname !== undefined) payload.nickname = nickname;
  if (avatar !== undefined) payload.avatar = avatar;
  if (phone !== undefined) payload.phone = phone;
  const user = await request({
    url: '/profile',
    method: 'PUT',
    data: payload
  });
  authStore.user = { ...authStore.user, ...user };
  uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  return user;
}

export async function rechargeBalance(amount) {
  const user = await request({
    url: '/profile/recharge',
    method: 'POST',
    data: { amount }
  });
  authStore.user = { ...authStore.user, ...user };
  uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  return user;
}

export async function addAddress(address) {
  const data = await request({
    url: '/addresses',
    method: 'POST',
    data: {
      name: address.name,
      phone: address.phone,
      province: address.province,
      city: address.city || '',
      detail: address.detail,
      is_default: address.isDefault ? 1 : 0
    }
  });
  mapAddresses(data);
}

export async function deleteAddressByIndex(index) {
  const addr = profileStore.addresses[index];
  if (!addr) return;
  const data = await request({
    url: `/addresses/${addr.id}`,
    method: 'DELETE'
  });
  mapAddresses(data);
}

export async function setDefaultAddress(index) {
  const addr = profileStore.addresses[index];
  if (!addr) return;
  const data = await request({
    url: `/addresses/${addr.id}/default`,
    method: 'PUT'
  });
  mapAddresses(data);
}

export async function claimCoupon(couponId) {
  uni.vibrateShort({});
  const data = await request({
    url: '/coupons/claim',
    method: 'POST',
    data: { id: couponId }
  });
  mapCoupons(data);
  if (authStore.user) {
    const count = profileStore.coupons.filter((x) => x.claimed).length;
    authStore.user = { ...authStore.user, coupon_count: count };
    uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  }
}

export async function payOrder(id) {
  const data = await request({ url: `/orders/${id}/pay`, method: 'POST' });
  profileStore.orders = data;
  const profile = await request({ url: '/profile' });
  if (authStore.user) {
    authStore.user = { ...authStore.user, ...profile };
    uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  }
  return data;
}

export async function cancelOrder(id) {
  const data = await request({ url: `/orders/${id}/cancel`, method: 'POST' });
  profileStore.orders = data;
  return data;
}

export async function receiveOrder(id) {
  const data = await request({ url: `/orders/${id}/receive`, method: 'POST' });
  profileStore.orders = data;
  return data;
}

function calcItemTotal(item) {
  const price = parseFloat(String(item.price).replace(/[^\d.]/g, '')) || 0;
  return price * (item.quantity || 1);
}

export async function refreshBalance() {
  const profile = await request({ url: '/profile' });
  if (authStore.user) {
    authStore.user = { ...authStore.user, ...profile };
    uni.setStorageSync('user_info', JSON.stringify(authStore.user));
  }
  return Number(authStore.user?.balance ?? 0);
}

export function assertSufficientBalance(total) {
  const balance = Number(authStore.user?.balance ?? 0);
  if (balance < total) {
    const err = new Error('香氛卡余额不足，请先充值');
    err.code = 'INSUFFICIENT_BALANCE';
    err.balance = balance;
    err.total = total;
    throw err;
  }
}

export function promptInsufficientBalance(balance, total) {
  uni.showModal({
    title: '余额不足',
    content: `香氛卡余额 ¥${Number(balance).toFixed(0)}，需支付 ¥${Number(total).toFixed(0)}，请先充值后再购买。`,
    confirmText: '去充值',
    cancelText: '知道了',
    success: (res) => {
      if (res.confirm) uni.navigateTo({ url: '/pages/recharge/recharge' });
    }
  });
}

function resolveAddressString(addressId) {
  const list = profileStore.addresses;
  const addr =
    (addressId != null && list.find((a) => a.id === addressId)) ||
    list.find((a) => a.isDefault) ||
    list[0];
  if (!addr) return null;
  return `${addr.name} (${addr.phone}) ${addr.province} ${addr.city || ''} ${addr.detail}`;
}

function buildOrderPayload(item, addressId) {
  const address = resolveAddressString(addressId);
  if (!address) {
    const err = new Error('请先选择收货地址');
    err.code = 'NO_ADDRESS';
    throw err;
  }
  const orderNo = 'O' + Math.floor(Math.random() * 90000000 + 10000000);
  return {
    orderNo,
    body: {
      id: orderNo,
      name: item.name,
      spec: item.spec,
      price: parseFloat(item.price).toFixed(2),
      quantity: item.quantity || 1,
      status: '待付款',
      icon: item.icon || 'box',
      bg: item.bg || '#f1f5f9',
      address,
      product_id: item.product_id || item.id
    }
  };
}

async function createOrder(item, addressId) {
  const { orderNo, body } = buildOrderPayload(item, addressId);
  const orders = await request({
    url: '/orders/checkout',
    method: 'POST',
    data: body
  });
  profileStore.orders = orders;
  return orderNo;
}

export async function checkout(items, addressId) {
  const orderIds = [];
  for (const item of items) {
    orderIds.push(await createOrder(item, addressId));
  }
  return orderIds;
}

export async function checkoutAndPay(items, addressId) {
  const orderIds = await checkout(items, addressId);
  const paidIds = [];
  try {
    for (const id of orderIds) {
      await payOrder(id);
      paidIds.push(id);
    }
    return orderIds;
  } catch (e) {
    for (const id of orderIds) {
      if (!paidIds.includes(id)) {
        await cancelOrder(id).catch(() => {});
      }
    }
    throw e;
  }
}

export async function buyNow(item, addressId) {
  if (!profileStore.addresses.length) {
    await request({ url: '/addresses' }).then(mapAddresses);
  }
  await refreshBalance();
  const total = calcItemTotal(item);
  assertSufficientBalance(total);
  const orderId = await createOrder(item, addressId);
  try {
    await payOrder(orderId);
  } catch (e) {
    await cancelOrder(orderId).catch(() => {});
    throw e;
  }
  return orderId;
}
