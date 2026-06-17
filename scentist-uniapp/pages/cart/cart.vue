<template>
  <PhoneShell show-nav active-tab="/pages/cart/cart">
    <!-- TopBar -->
    <view class="header-container">
      <view class="header-left">
        <text class="eyebrow">香学家</text>
        <text class="title">香袋</text>
      </view>
    </view>

    <!-- Cart items list -->
    <view class="cart-items-section">
      <view class="cart-list" v-if="cartItems.length > 0">
        <view 
          v-for="(item, index) in cartItems" 
          :key="item.name" 
          class="cart-item-card"
        >
          <view class="bottle-display" @click="navToDetail(item.name)">
            <FragranceImage :src="item.image" :tone="item.tone" small />
          </view>
          
          <view class="item-info">
            <text class="brand">{{ item.brand }}</text>
            <text class="name" @click="navToDetail(item.name)">{{ item.name }}</text>
            <text class="spec">{{ item.ml }}</text>
            
            <view class="price-quantity-row">
              <text class="price">{{ item.price }}</text>
              
              <!-- Quantity adjustment buttons -->
              <view class="quantity-selector">
                <view class="qty-btn" @click="decrementQty(index)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </view>
                <text class="qty-num">{{ item.qty }}</text>
                <view class="qty-btn" @click="incrementQty(index)">
                  <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                </view>
              </view>
            </view>
          </view>
          
          <view class="delete-btn" @click="removeItem(index)">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b0928e" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
          </view>
        </view>
      </view>
      
      <!-- Empty Cart -->
      <view v-else class="empty-state">
        <text>香袋里空空的，快去挑选专属香气吧</text>
      </view>
    </view>

    <!-- Pricing Summary Section -->
    <view class="pricing-summary-section" v-if="cartItems.length > 0">
      <view class="summary-card">
        <view class="summary-row">
          <text class="label">商品小计</text>
          <text class="val">¥ {{ subtotal }}</text>
        </view>
        
        <view class="divider"></view>
        
        <view class="total-row">
          <text class="total-label">合计</text>
          <text class="total-val">¥ {{ subtotal }}</text>
        </view>
        
        <view class="checkout-btn scent-btn" @click="goCheckout">确认结算</view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import FragranceImage from '../../components/FragranceImage.vue';
import { cartStore, fetchCart, updateQty } from '../../stores/cart.js';
import { setCartCheckout } from '../../stores/checkoutSession.js';
import { isLoggedIn } from '../../stores/auth.js';

const cartItems = computed(() =>
  cartStore.items.map((item) => ({
    ...item,
    qty: item.quantity,
    ml: item.spec,
    price: `¥ ${parseFloat(item.price || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`
  }))
);

onShow(async () => {
  if (!isLoggedIn()) {
    uni.reLaunch({ url: '/pages/login/login' });
    return;
  }
  await fetchCart();
});

const subtotal = computed(() => {
  return cartStore.items.reduce((acc, item) => acc + parseFloat(item.price || 0) * item.quantity, 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 });
});

const incrementQty = (index) => {
  const item = cartStore.items[index];
  if (item) updateQty({ id: item.id, type: 'add' });
};

const decrementQty = (index) => {
  const item = cartStore.items[index];
  if (item) updateQty({ id: item.id, type: 'sub' });
};

const removeItem = (index) => {
  const item = cartStore.items[index];
  if (item) updateQty({ id: item.id, type: 'sub' });
};

const navToDetail = (item) => {
  uni.navigateTo({ url: `/pages/product/product?id=${item.product_id}` });
};

const goCheckout = () => {
  if (!cartStore.items.length) {
    uni.showToast({ title: '香袋是空的', icon: 'none' });
    return;
  }
  setCartCheckout();
  uni.navigateTo({ url: '/pages/checkout/checkout' });
};
</script>

<style scoped>
/* Header/TopBar */
.header-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 48px 24px 0 24px;
}

.header-left {
  display: flex;
  flex-direction: column;
}

.header-left .eyebrow {
  font-size: 11px;
  letter-spacing: 0.34em;
  color: #b0928e;
}

.header-left .title {
  margin-top: 4px;
  font-family: serif;
  font-size: 30px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #473532;
}

/* Cart Items Section */
.cart-items-section {
  margin-top: 32px;
  padding: 0 24px;
}

.cart-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item-card {
  position: relative;
  display: flex;
  gap: 16px;
  border-radius: 26px; /* 1.65rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 16px;
  box-shadow: 0 18px 46px rgba(118, 81, 76, 0.1);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.bottle-display {
  width: 80px;
  display: flex;
  justify-content: center;
  cursor: pointer;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.item-info .brand {
  font-size: 10px;
  letter-spacing: 0.22em;
  color: #b6998f;
}

.item-info .name {
  margin-top: 4px;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: #4f3c39;
  cursor: pointer;
}

.item-info .spec {
  margin-top: 4px;
  font-size: 11px;
  letter-spacing: 0.08em;
  color: #967a74;
}

.price-quantity-row {
  margin-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.item-info .price {
  font-family: serif;
  font-size: 16px;
  color: #7f5c57;
}

.quantity-selector {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.36);
  padding: 4px 8px;
  color: #765d58;
}

.qty-btn {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.qty-num {
  font-size: 12px;
  font-weight: 500;
  min-width: 12px;
  text-align: center;
}

.delete-btn {
  position: absolute;
  right: 16px;
  top: 16px;
  cursor: pointer;
}

/* Empty Cart */
.empty-state {
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.36);
  padding: 48px 24px;
  text-align: center;
  backdrop-filter: blur(20px);
}

.empty-state text {
  font-size: 13px;
  letter-spacing: 0.08em;
  color: #967a74;
}

/* Pricing Summary Section */
.pricing-summary-section {
  margin-top: 24px;
  padding: 0 24px;
}

.summary-card {
  border-radius: 32px; /* 2rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.45);
  padding: 20px;
  box-shadow: 0 24px 64px rgba(118, 81, 76, 0.13);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
}

.summary-row .label {
  font-size: 13px;
  letter-spacing: 0.08em;
  color: #8d706a;
}

.summary-row .val {
  font-size: 13px;
  letter-spacing: 0.08em;
  color: #8d706a;
}

.divider {
  height: 1px;
  background-color: rgba(216, 183, 141, 0.25);
  margin: 20px 0;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 20px;
}

.total-label {
  font-size: 13px;
  letter-spacing: 0.14em;
  color: #5f4945;
}

.total-val {
  font-family: serif;
  font-size: 26px;
  color: #6f514c;
}

.checkout-btn {
  width: 100%;
  height: 44px;
  border-radius: 9999px;
  background-color: #7f5c57;
  font-size: 14px;
  letter-spacing: 0.1em;
  color: #ffffff;
  box-shadow: 0 16px 34px rgba(105, 69, 65, 0.22);
  cursor: pointer;
}
</style>
