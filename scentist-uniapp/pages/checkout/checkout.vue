<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">结算台</text>
          <text class="title">确认购买</text>
        </view>
      </view>
    </view>

    <view class="list-section">
      <view class="list-card">
        <text class="card-eyebrow">结算台</text>
        <text class="card-title">确认购买</text>

        <view class="address-block">
          <view v-if="defaultAddress" class="address-card" @click="openAddressPicker">
            <view class="address-row-top">
              <text class="address-label">收货地址</text>
              <text class="address-action">更换</text>
            </view>
            <text class="address-text">
              {{ defaultAddress.province }} {{ defaultAddress.city || '' }} {{ defaultAddress.detail }}
            </text>
            <text class="address-meta">{{ defaultAddress.name }} {{ defaultAddress.phone }}</text>
          </view>
          <view v-else class="address-empty" @click="openForm">
            <view class="address-row-top">
              <text class="address-label">收货地址</text>
              <text class="address-action accent">+ 快捷添加</text>
            </view>
            <text class="address-hint">请先添加收货地址，提交订单前需填写</text>
          </view>
        </view>

        <view class="items-stack">
          <view v-for="(item, idx) in summaryLines" :key="idx" class="item-pill">
            <text>{{ item }}</text>
          </view>
        </view>

        <view v-if="checkoutItems.length" class="cart-preview">
          <view v-for="(item, idx) in checkoutItems" :key="item.id || item.product_id || idx" class="cart-line">
            <text>{{ item.name }} × {{ item.quantity }}</text>
            <text class="line-price">¥{{ (parseFloat(item.price) * item.quantity).toFixed(0) }}</text>
          </view>
          <view class="total-row">
            <text>合计</text>
            <text class="total-val">¥ {{ totalAmount }}</text>
          </view>
        </view>

        <view
          :class="['checkout-btn', 'scent-btn', submitting ? 'is-disabled' : '']"
          @click="!submitting && submitOrder()"
        >{{ submitting ? '提交中…' : '提交订单' }}</view>
      </view>
    </view>

    <view v-if="showForm" class="form-overlay">
      <view class="form-mask" @click="closeForm"></view>
      <view class="form-card" @click.stop>
        <text class="form-title">快捷添加地址</text>
        <input v-model="form.name" type="text" placeholder="收件人" />
        <input v-model="form.phone" type="number" placeholder="手机号" />
        <input v-model="form.province" type="text" placeholder="省 / 直辖市" />
        <input v-model="form.city" type="text" placeholder="城市（可选）" />
        <input v-model="form.detail" type="text" placeholder="详细地址" />
        <view class="default-row">
          <switch :checked="form.isDefault" color="#7f5c57" @change="onDefaultChange" />
          <text>设为默认地址</text>
        </view>
        <view class="save-btn scent-btn" @click="saveAddress">保存并使用</view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { onLoad, onShow, onBackPress } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { cartStore, fetchCart } from '../../stores/cart.js';
import { checkoutSession, setCartCheckout, clearCheckoutSession } from '../../stores/checkoutSession.js';
import { profileStore, loadProfileBundle, checkoutAndPay, addAddress, promptInsufficientBalance } from '../../stores/profile.js';
import { requireLogin, authStore } from '../../stores/auth.js';
import { safeNavigateBack } from '../../utils/nav.js';

const submitting = ref(false);
const showForm = ref(false);
const form = reactive({ name: '', phone: '', province: '', city: '', detail: '', isDefault: true });

const checkoutItems = computed(() =>
  checkoutSession.mode === 'buyNow' ? checkoutSession.items : cartStore.items
);

const defaultAddress = computed(
  () => profileStore.addresses.find((a) => a.isDefault) || profileStore.addresses[0]
);

const totalAmount = computed(() =>
  checkoutItems.value
    .reduce((acc, item) => acc + parseFloat(item.price || 0) * item.quantity, 0)
    .toLocaleString('zh-CN', { maximumFractionDigits: 0 })
);

const orderTotal = computed(() =>
  checkoutItems.value.reduce((acc, item) => acc + parseFloat(item.price || 0) * item.quantity, 0)
);

const cardBalance = computed(() => Number(authStore.user?.balance ?? 0));

const summaryLines = computed(() => [
  `支付方式：会员香氛卡（余额支付）`,
  `香氛卡余额：¥ ${cardBalance.value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`,
  `商品数量：${checkoutItems.value.length} 件`
]);

onLoad((options) => {
  if (options?.mode !== 'buyNow') {
    setCartCheckout();
  }
});

onBackPress(() => {
  if (showForm.value) {
    closeForm();
    return true;
  }
  return false;
});

onShow(async () => {
  if (!requireLogin()) return;
  await Promise.all([fetchCart(), loadProfileBundle()]);
});

const openForm = () => { showForm.value = true; };
const closeForm = () => { showForm.value = false; };
const onDefaultChange = (e) => { form.isDefault = !!e.detail.value; };

const openAddressPicker = () => {
  uni.navigateTo({ url: '/pages/addresses/addresses' });
};

const saveAddress = async () => {
  if (!form.name || !form.phone || !form.province || !form.detail) {
    uni.showToast({ title: '请填写完整地址', icon: 'none' });
    return;
  }
  await addAddress({ ...form });
  closeForm();
  form.name = '';
  form.phone = '';
  form.province = '';
  form.city = '';
  form.detail = '';
  form.isDefault = true;
  uni.showToast({ title: '地址已保存', icon: 'success' });
};

const goBack = () => safeNavigateBack(checkoutSession.returnUrl);

const promptRecharge = () => {
  promptInsufficientBalance(cardBalance.value, orderTotal.value);
};

const submitOrder = async () => {
  if (!checkoutItems.value.length) {
    uni.showToast({ title: checkoutSession.mode === 'buyNow' ? '商品信息缺失' : '香袋是空的', icon: 'none' });
    return;
  }
  if (!defaultAddress.value) {
    openForm();
    return;
  }
  if (orderTotal.value > cardBalance.value) {
    promptRecharge();
    return;
  }
  submitting.value = true;
  try {
    const items = checkoutItems.value.map((i) => ({
      name: i.name,
      spec: i.spec,
      price: i.price,
      quantity: i.quantity,
      product_id: i.product_id,
      icon: i.icon || 'bottle',
      bg: i.bg || '#f6dcdf'
    }));
    await checkoutAndPay(items, defaultAddress.value.id);
    await fetchCart();
    clearCheckoutSession();
    uni.showToast({ title: '订单提交成功', icon: 'success' });
    setTimeout(() => uni.redirectTo({ url: '/pages/orders/orders' }), 800);
  } catch (e) {
    await fetchCart();
    if (e?.code === 'NO_ADDRESS') {
      openForm();
    } else if (e?.code === 'INSUFFICIENT_BALANCE') {
      promptRecharge();
    }
  } finally {
    submitting.value = false;
  }
};
</script>

<style scoped>
.header-container { display: flex; align-items: flex-start; padding: 48px 24px 0 24px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.back-arrow-btn {
  width: 44px; height: 44px; border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.42);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 12px 30px rgba(121,84,78,0.08); backdrop-filter: blur(20px);
}
.title-meta { display: flex; flex-direction: column; }
.eyebrow { font-size: 11px; letter-spacing: 0.34em; color: #b0928e; }
.title { margin-top: 4px; font-family: serif; font-size: 26px; font-weight: 600; letter-spacing: 0.08em; color: #473532; }
.list-section { margin-top: 32px; padding: 0 24px; }
.list-card {
  border-radius: 32px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 24px;
  box-shadow: 0 24px 64px rgba(118,81,76,0.11); backdrop-filter: blur(30px);
}
.card-eyebrow { font-size: 11px; letter-spacing: 0.28em; color: #b0928e; }
.card-title { display: block; margin-top: 8px; font-family: serif; font-size: 24px; letter-spacing: 0.06em; color: #473532; }
.address-block { margin-top: 20px; }
.address-card,
.address-empty {
  display: flex; flex-direction: column; align-items: stretch; width: 100%;
  border-radius: 16px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.34); padding: 16px; backdrop-filter: blur(20px);
  box-sizing: border-box;
}
.address-empty { border-color: rgba(185,133,134,0.35); background-color: rgba(241,216,220,0.28); }
.address-row-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; gap: 12px; }
.address-label { flex-shrink: 0; font-size: 11px; letter-spacing: 0.16em; color: #b0928e; white-space: nowrap; }
.address-action { flex-shrink: 0; font-size: 11px; letter-spacing: 0.08em; color: #967a74; white-space: nowrap; }
.address-action.accent { color: #7f5c57; font-weight: 500; }
.address-text { display: block; width: 100%; font-size: 13px; line-height: 1.55; letter-spacing: 0.06em; color: #473532; word-break: break-all; }
.address-meta { display: block; width: 100%; margin-top: 6px; font-size: 12px; color: #967a74; }
.address-hint { display: block; width: 100%; font-size: 12px; line-height: 1.5; color: #967a74; }
.items-stack { margin-top: 16px; display: flex; flex-direction: column; gap: 12px; }
.item-pill {
  border-radius: 16px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.34); padding: 16px; backdrop-filter: blur(20px);
}
.item-pill text { font-size: 13px; line-height: 1.6; letter-spacing: 0.08em; color: #5f4945; }
.cart-preview {
  margin-top: 20px; border-radius: 16px; border: 1px solid rgba(255,255,255,0.65);
  background-color: rgba(255,255,255,0.28); padding: 16px;
}
.cart-line { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; color: #5f4945; }
.line-price { font-family: serif; color: #7f5c57; }
.total-row {
  display: flex; justify-content: space-between; margin-top: 12px;
  padding-top: 12px; border-top: 1px solid rgba(216,183,141,0.2);
}
.total-val { font-family: serif; font-size: 18px; color: #7f5c57; }
.checkout-btn {
  width: 100%; height: 44px; margin-top: 24px;
  border-radius: 9999px; background-color: #7f5c57;
  font-size: 14px; letter-spacing: 0.1em; color: #ffffff;
  box-shadow: 0 12px 28px rgba(105,69,65,0.2);
}
.checkout-btn.is-disabled { opacity: 0.55; pointer-events: none; }

.form-overlay {
  position: fixed; left: 0; right: 0; top: 0; bottom: 0;
  z-index: 1000; display: flex; align-items: flex-end;
}
.form-mask { position: absolute; inset: 0; background: rgba(71,53,50,0.3); }
.form-card {
  position: relative; z-index: 1; width: 100%; margin: 0 16px 24px;
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.85);
  background-color: #fff; padding: 24px;
  box-shadow: 0 24px 48px rgba(93,60,57,0.15);
}
.form-card input {
  width: 100%; margin-bottom: 12px; border-radius: 14px;
  border: 1px solid rgba(216,183,141,0.35); background-color: rgba(255,255,255,0.9);
  padding: 12px 14px; font-size: 14px; color: #5f4945; box-sizing: border-box;
}
.form-title { display: block; margin-bottom: 16px; font-family: serif; font-size: 20px; color: #473532; }
.default-row {
  display: flex; align-items: center; gap: 10px;
  margin: 4px 0 16px; font-size: 13px; color: #80625d;
}
.save-btn {
  width: 100%; height: 44px; border-radius: 9999px;
  background-color: #7f5c57; color: #fff; font-size: 14px; letter-spacing: 0.1em;
  display: flex; align-items: center; justify-content: center;
}
</style>
