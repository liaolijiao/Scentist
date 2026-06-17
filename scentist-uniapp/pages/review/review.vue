<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">购买后分享</text>
          <text class="title">发布香评</text>
        </view>
      </view>
    </view>

    <view v-if="productName" class="form-section">
      <view class="product-card">
        <text class="product-label">评价商品</text>
        <text class="product-name">{{ productName }}</text>
        <text v-if="orderSpec" class="product-spec">{{ orderSpec }}</text>
      </view>

      <view class="field-block">
        <text class="field-label">评分</text>
        <view class="stars-row">
          <view
            v-for="n in 5"
            :key="n"
            :class="['star-btn', n <= stars ? 'active' : '']"
            @click="stars = n"
          >
            <text>★</text>
          </view>
        </view>
      </view>

      <view class="field-block">
        <text class="field-label">香评内容</text>
        <textarea
          v-model="body"
          class="review-input"
          maxlength="200"
          placeholder="分享持香、场合或你的真实感受…"
        />
        <text class="hint">{{ body.length }}/200</text>
      </view>

      <view class="submit-btn scent-btn" @click="submit">发布香评</view>
    </view>

    <view v-else class="empty-state">
      <text>无法加载订单信息</text>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { request } from '../../utils/request.js';
import { safeNavigateBack } from '../../utils/nav.js';
import { requireLogin } from '../../stores/auth.js';

const orderId = ref('');
const productId = ref('');
const productName = ref('');
const orderSpec = ref('');
const stars = ref(5);
const body = ref('');
const submitting = ref(false);

onLoad(async (options) => {
  if (!requireLogin()) return;
  orderId.value = options?.order_id || '';
  productId.value = options?.product_id || '';
  productName.value = options?.name ? decodeURIComponent(options.name) : '';
  orderSpec.value = options?.spec ? decodeURIComponent(options.spec) : '';

  try {
    const status = await request({
      url: '/reviews/status',
      data: {
        order_id: orderId.value,
        product_id: productId.value
      }
    });
    if (!status.can_review) {
      uni.showToast({ title: status.reviewed ? '该订单已评价' : '暂不可评价', icon: 'none' });
      setTimeout(() => safeNavigateBack('/pages/orders/orders'), 800);
      return;
    }
    if (status.product_id) productId.value = String(status.product_id);
  } catch (e) {
    console.error(e);
  }
});

async function submit() {
  if (submitting.value) return;
  if (!body.value.trim()) {
    uni.showToast({ title: '请填写香评内容', icon: 'none' });
    return;
  }
  if (body.value.trim().length < 4) {
    uni.showToast({ title: '香评至少 4 个字', icon: 'none' });
    return;
  }
  submitting.value = true;
  try {
    await request({
      url: '/reviews',
      method: 'POST',
      data: {
        order_id: orderId.value,
        product_id: productId.value ? Number(productId.value) : undefined,
        stars: stars.value,
        body: body.value.trim()
      }
    });
    uni.showToast({ title: '香评发布成功', icon: 'success' });
    setTimeout(() => {
      if (productId.value) {
        uni.redirectTo({ url: `/pages/product/product?id=${productId.value}` });
      } else {
        safeNavigateBack('/pages/orders/orders');
      }
    }, 600);
  } catch (e) {
    console.error(e);
  } finally {
    submitting.value = false;
  }
}

const goBack = () => safeNavigateBack('/pages/orders/orders');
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
.title {
  margin-top: 4px; font-family: serif; font-size: 26px; font-weight: 600;
  letter-spacing: 0.08em; color: #473532;
}
.form-section { margin-top: 28px; padding: 0 24px 32px; display: flex; flex-direction: column; gap: 20px; }
.product-card {
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 20px;
  box-shadow: 0 20px 50px rgba(118,81,76,0.1); backdrop-filter: blur(30px);
}
.product-label { font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.product-name {
  display: block; margin-top: 8px; font-family: serif; font-size: 22px; color: #473532;
}
.product-spec { display: block; margin-top: 6px; font-size: 12px; color: #967a74; }
.field-block { display: flex; flex-direction: column; gap: 10px; }
.field-label { font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.stars-row { display: flex; gap: 8px; }
.star-btn {
  width: 40px; height: 40px; border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.34);
  display: flex; align-items: center; justify-content: center;
}
.star-btn text { font-size: 18px; color: #c4aaa4; }
.star-btn.active { background-color: rgba(241,216,220,0.8); border-color: rgba(185,133,134,0.45); }
.star-btn.active text { color: #b98586; }
.review-input {
  width: 100%; min-height: 140px; border-radius: 20px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.44);
  padding: 14px 16px; font-size: 14px; line-height: 1.6; color: #473532; box-sizing: border-box;
}
.hint { font-size: 11px; color: #b0928e; text-align: right; }
.submit-btn {
  margin-top: 8px; height: 46px; border-radius: 9999px;
  background-color: #7f5c57; color: #fff; font-size: 14px; letter-spacing: 0.12em;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 12px 28px rgba(105,69,65,0.2);
}
.empty-state { margin-top: 48px; text-align: center; color: #967a74; }
</style>
