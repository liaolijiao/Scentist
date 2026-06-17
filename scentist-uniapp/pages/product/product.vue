<template>
  <PhoneShell :show-nav="false">
    <!-- TopBar with back button -->
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">香学家</text>
          <text class="title">商品详情</text>
        </view>
      </view>
    </view>

    <!-- Main product info card with glass cover -->
    <view class="product-showcase-section" v-if="product">
      <view class="showcase-card">
        <!-- Glass card content shading -->
        <view class="featured-gradient-bg"></view>
        
        <view class="showcase-content">
          <!-- Central floating perfume bottle -->
          <view class="central-bottle">
            <FragranceImage :src="product.image" :tone="product.tone" />
          </view>
          
          <view class="product-metadata">
            <text class="brand">{{ product.brand }}</text>
            <text class="name">{{ product.name }}</text>
            <text class="desc">{{ product.desc }}</text>
            
            <view class="specs-grid">
              <view class="info-cell">
                <text class="lbl">香调</text>
                <text class="val">{{ product.tag }}</text>
              </view>
              <view class="info-cell">
                <text class="lbl">规格</text>
                <text class="val">{{ product.ml }}</text>
              </view>
            </view>
            
            <text class="price">{{ product.price }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- Action Buttons -->
    <view class="actions-section" v-if="product">
      <view v-if="canReview" class="review-banner scent-btn" @click="goWriteReview">
        <text class="review-banner-title">购买后可分享真实感受</text>
        <text class="review-banner-action">写香评 →</text>
      </view>
      <view class="actions-grid">
        <view class="secondary-action-btn scent-btn" @click="addToCartHandler">加入香袋</view>
        <view class="primary-action-btn scent-btn" @click="buyNowHandler">立即购买</view>
      </view>
    </view>

    <!-- Reviews -->
    <view v-if="product" class="section-container">
      <view class="section-header">
        <text class="section-title">香评</text>
        <text v-if="reviewCount" class="section-tag">{{ reviewCount }} 条 · 好评 {{ goodRate }}%</text>
      </view>
      <view v-if="reviews.length" class="whispers-card">
        <view
          v-for="(item, index) in reviews"
          :key="index"
          :class="['whisper-item', index < reviews.length - 1 ? 'with-divider' : '']"
        >
          <text class="whisper-meta">{{ item.username }} · {{ item.rating }}★ · {{ item.spec || product.ml }}</text>
          <text class="whisper-body">{{ item.content }}</text>
        </view>
      </view>
      <view v-else class="reviews-empty">
        <text>暂无香评，购买确认收货后可发布第一条</text>
      </view>
    </view>

    <!-- Similar Scents Section -->
    <view class="section-container">
      <view class="section-header">
        <text class="section-title">相近香气</text>
      </view>
      
      <view class="product-grid">
        <view 
          v-for="item in similarProducts" 
          :key="item.name" 
          class="product-card"
          @click="navToDetail(item)"
        >
          <view class="card-glass-shading"></view>
          <FavoriteHeart :product-id="item.id" @click="toggleLike(item)" />
          <view class="bottle-display">
            <FragranceImage :src="item.image" :tone="item.tone" small />
          </view>
          <view class="card-info">
            <text class="brand">{{ item.brand }}</text>
            <text class="name">{{ item.name }}</text>
            <text class="note">{{ item.note }}</text>
            <text class="price">{{ item.price }}</text>
          </view>
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import FragranceImage from '../../components/FragranceImage.vue';
import { request } from '../../utils/request.js';
import { addToCart } from '../../stores/cart.js';
import FavoriteHeart from '../../components/FavoriteHeart.vue';
import { toggleFavorite, fetchFavorites } from '../../stores/favorites.js';
import { loadProfileBundle } from '../../stores/profile.js';
import { setBuyNowCheckout } from '../../stores/checkoutSession.js';
import { safeNavigateBack } from '../../utils/nav.js';
import { requireLogin, isLoggedIn } from '../../stores/auth.js';

const product = ref(null);
const similarProducts = ref([]);
const canReview = ref(false);
const reviewOrderId = ref('');

const reviews = computed(() => product.value?.reviews || []);
const reviewCount = computed(() => product.value?.reviewCount || 0);
const goodRate = computed(() => product.value?.goodRate ?? 100);

async function loadProduct(id, name) {
  if (id) {
    product.value = await request({ url: `/products/${id}`, auth: false });
  } else if (name) {
    const list = await request({ url: '/products', data: { q: name }, auth: false });
    product.value = list.find((p) => p.name === name) || list[0];
  }
  if (product.value?.id) {
    const all = await request({ url: '/products', auth: false });
    similarProducts.value = all.filter((p) => p.id !== product.value.id && p.tag === product.value.tag).slice(0, 2);
  }
}

async function checkReviewStatus() {
  canReview.value = false;
  reviewOrderId.value = '';
  if (!product.value?.id || !isLoggedIn()) return;
  try {
    const status = await request({
      url: '/reviews/status',
      data: { product_id: product.value.id }
    });
    canReview.value = !!status.can_review;
    reviewOrderId.value = status.order_id || '';
  } catch (e) {
    console.error(e);
  }
}

onLoad(async (options) => {
  const id = options?.id;
  const name = options?.name ? decodeURIComponent(options.name) : '';
  try {
    await loadProduct(id, name);
    await checkReviewStatus();
  } catch (e) {
    console.error(e);
  }
});

onShow(async () => {
  if (isLoggedIn()) {
    await fetchFavorites();
    await loadProfileBundle();
  }
  if (product.value?.id) {
    try {
      product.value = await request({ url: `/products/${product.value.id}`, auth: false });
      await checkReviewStatus();
    } catch (e) {
      console.error(e);
    }
  }
});

const goBack = () => safeNavigateBack('/pages/index/index');

const addToCartHandler = async () => {
  if (!product.value) return;
  await addToCart({ id: product.value.id, spec: product.value.ml });
  uni.showToast({ title: '已成功加入香袋', icon: 'success' });
};

const buyNowHandler = () => {
  if (!product.value) return;
  if (!requireLogin()) return;

  const price = parseFloat(String(product.value.price).replace(/[^\d.]/g, ''));
  setBuyNowCheckout(
    {
      name: product.value.name,
      spec: product.value.ml,
      price,
      quantity: 1,
      product_id: product.value.id,
      icon: 'bottle',
      bg: product.value.tone === 'gold' ? '#ead0ad' : '#f6dcdf'
    },
    product.value.id
  );
  uni.navigateTo({ url: '/pages/checkout/checkout?mode=buyNow' });
};

const navToDetail = async (item) => {
  await loadProduct(String(item.id), '');
  uni.pageScrollTo({ scrollTop: 0, duration: 300 });
  await checkReviewStatus();
};

const goWriteReview = () => {
  if (!reviewOrderId.value || !product.value) return;
  const q = [
    `order_id=${encodeURIComponent(reviewOrderId.value)}`,
    `product_id=${product.value.id}`,
    `name=${encodeURIComponent(product.value.name)}`,
    `spec=${encodeURIComponent(product.value.ml || '')}`
  ].join('&');
  uni.navigateTo({ url: `/pages/review/review?${q}` });
};

const toggleLike = async (item) => {
  if (item?.id) await toggleFavorite(item.id);
};
</script>

<style scoped>
/* Header/TopBar */
.header-container {
  display: flex;
  align-items: flex-start;
  padding: 48px 24px 0 24px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.back-arrow-btn {
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 30px rgba(121, 84, 78, 0.08);
  backdrop-filter: blur(20px);
  cursor: pointer;
}

.title-meta {
  display: flex;
  flex-direction: column;
}

.eyebrow {
  font-size: 11px;
  letter-spacing: 0.34em;
  color: #b0928e;
}

.title {
  margin-top: 4px;
  font-family: serif;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #473532;
}

/* Product Showcase */
.product-showcase-section {
  margin-top: 28px;
  padding: 0 24px;
}

.showcase-card {
  position: relative;
  overflow: hidden;
  border-radius: 36px; /* 2.2rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 24px;
  box-shadow: 0 28px 70px rgba(125, 82, 78, 0.13);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.featured-gradient-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom right, rgba(255, 255, 255, 0.45), rgba(247, 223, 227, 0.24), rgba(234, 208, 173, 0.2));
  z-index: 1;
  pointer-events: none;
}

.showcase-content {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
}

.central-bottle {
  display: flex;
  justify-content: center;
  padding: 16px 0;
}

.product-metadata {
  margin-top: 24px;
  display: flex;
  flex-direction: column;
}

.product-metadata .brand {
  font-size: 11px;
  letter-spacing: 0.28em;
  color: #b0928e;
}

.product-metadata .name {
  margin-top: 8px;
  font-family: serif;
  font-size: 28px;
  letter-spacing: 0.06em;
  color: #473532;
}

.product-metadata .desc {
  margin-top: 12px;
  font-size: 13px;
  font-weight: 300;
  line-height: 1.6;
  letter-spacing: 0.08em;
  color: #8d706a;
}

.specs-grid {
  margin-top: 20px;
  display: grid;
  grid-template-cols: repeat(2, 1fr);
  gap: 12px;
}

.info-cell {
  border-radius: 20px; /* 1.25rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.32);
  padding: 16px;
  backdrop-filter: blur(20px);
}

.info-cell .lbl {
  display: block;
  font-size: 10px;
  letter-spacing: 0.2em;
  color: #b0928e;
}

.info-cell .val {
  display: block;
  margin-top: 4px;
  font-size: 14px;
  letter-spacing: 0.08em;
  color: #5f4945;
  font-weight: 500;
}

.product-metadata .price {
  margin-top: 24px;
  font-family: serif;
  font-size: 27px;
  color: #6f514c;
}

/* Actions Section */
.actions-section {
  margin-top: 20px;
  padding: 0 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.review-banner {
  border-radius: 20px;
  border: 1px solid rgba(185, 133, 134, 0.35);
  background: linear-gradient(to right, rgba(241, 216, 220, 0.65), rgba(255, 255, 255, 0.42));
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.review-banner-title { font-size: 12px; letter-spacing: 0.06em; color: #7f5c57; }
.review-banner-action { font-size: 12px; letter-spacing: 0.08em; color: #b98586; font-weight: 500; }

.actions-grid {
  display: flex;
  flex-direction: row;
  gap: 12px;
}

.secondary-action-btn,
.primary-action-btn {
  flex: 1;
  height: 44px;
  border-radius: 9999px;
  font-size: 13px;
  letter-spacing: 0.06em;
}

.secondary-action-btn {
  border: 1px solid rgba(216, 183, 141, 0.45);
  background-color: rgba(255, 255, 255, 0.55);
  color: #6f514c;
  box-shadow: 0 10px 24px rgba(118, 81, 76, 0.08);
}

.primary-action-btn {
  background-color: #7f5c57;
  color: #ffffff;
  box-shadow: 0 12px 28px rgba(105, 69, 65, 0.2);
}

/* Similar products */
.section-container {
  margin-top: 32px;
  padding: 0 24px;
}

.section-header {
  margin-bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.section-tag {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: #b0928e;
}

.whispers-card {
  border-radius: 26px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 20px;
  box-shadow: 0 20px 50px rgba(118, 81, 76, 0.1);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.whisper-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.whisper-item.with-divider {
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(176, 146, 142, 0.18);
}

.whisper-meta {
  font-size: 11px;
  letter-spacing: 0.06em;
  color: #b0928e;
}

.whisper-body {
  font-size: 13px;
  line-height: 1.65;
  letter-spacing: 0.04em;
  color: #4f3c39;
}

.reviews-empty {
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.36);
  padding: 24px;
  text-align: center;
  backdrop-filter: blur(20px);
}
.reviews-empty text { font-size: 12px; letter-spacing: 0.06em; color: #967a74; line-height: 1.6; }

.section-title {
  font-family: serif;
  font-size: 21px;
  letter-spacing: 0.08em;
  color: #473532;
}

.product-grid {
  display: grid;
  grid-template-cols: repeat(2, 1fr);
  gap: 16px;
}

.product-card {
  position: relative;
  min-height: 260px;
  overflow: hidden;
  border-radius: 26px; /* 1.65rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 16px;
  box-shadow: 0 20px 50px rgba(118, 81, 76, 0.1);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.card-glass-shading {
  position: absolute;
  inset: 0 0 auto 0;
  height: 112px;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0.5), transparent);
  pointer-events: none;
}

.product-card :deep(.heart-icon-button) {
  position: absolute;
  right: 12px;
  top: 12px;
  z-index: 20;
}

.bottle-display {
  position: relative;
  z-index: 10;
  display: flex;
  justify-content: center;
  margin-top: 12px;
}

.card-info {
  position: relative;
  z-index: 10;
  margin-top: 16px;
  display: flex;
  flex-direction: column;
}

.card-info .brand {
  font-size: 10px;
  letter-spacing: 0.22em;
  color: #b6998f;
}

.card-info .name {
  margin-top: 4px;
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: #4f3c39;
}

.card-info .note {
  margin-top: 8px;
  min-height: 32px;
  font-size: 11px;
  font-weight: 300;
  line-height: 1.4;
  letter-spacing: 0.05em;
  color: #967a74;
}

.card-info .price {
  margin-top: 12px;
  font-family: serif;
  font-size: 17px;
  color: #7f5c57;
}
</style>
