<template>
  <PhoneShell show-nav active-tab="/pages/index/index">
    <!-- Header/TopBar -->
    <view class="header-container">
      <view class="header-left">
        <text class="eyebrow">香学家</text>
        <text class="title">Scentist</text>
      </view>
      <view class="header-right">
        <!-- Bell Notification Button -->
        <view class="icon-button" @click="clickBell">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        </view>
        <!-- Bookmark Favorites Button -->
        <view class="icon-button relative" @click="navToFavorites">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>
          <view class="red-badge"></view>
        </view>
      </view>
    </view>

    <!-- Search pill -->
    <view class="search-section" @click="navToSearch">
      <view class="search-pill">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a98d88" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <text class="search-placeholder">搜索香调、品牌或心情</text>
      </view>
    </view>

    <!-- Today's Fragrance Archive section -->
    <view class="featured-section">
      <view class="featured-card">
        <view class="featured-gradient-bg"></view>
        <view class="featured-content">
          <text class="card-eyebrow">{{ featured.eyebrow }}</text>
          <text class="card-title">{{ featured.title }}</text>
          <text class="card-desc">{{ featured.desc }}</text>
          <view class="card-button" @click="navToDiscover">
            <text>开始试香</text>
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </view>
        </view>
        <!-- Floating bottle showcase -->
        <view class="featured-bottle-float">
          <FragranceImage :src="featuredImage" :tone="featuredTone" hero />
        </view>
      </view>
    </view>

    <!-- Editor's Choices -->
    <view class="section-container">
      <view class="section-header">
        <text class="section-title">编辑精选</text>
        <view class="section-link" @click="navToDiscover">
          <text>查看全部</text>
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </view>
      </view>
      
      <view class="product-grid">
        <view 
          v-for="item in editorChoices" 
          :key="item.id" 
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

    <!-- Latest whispers -->
    <view v-if="recentWhispers.length" class="section-container">
      <view class="section-header">
        <text class="section-title">最新香评</text>
        <text class="section-tag">Whispers</text>
      </view>
      <view class="whispers-card">
        <view
          v-for="(item, index) in recentWhispers"
          :key="index"
          :class="['whisper-item', index < recentWhispers.length - 1 ? 'with-divider' : '']"
        >
          <text class="whisper-meta">
            {{ item.fragrance }} · {{ item.alias }} · {{ item.stars }}★ · {{ item.spec }}
          </text>
          <text class="whisper-body">{{ item.body }}</text>
        </view>
      </view>
    </view>

    <!-- New Arrivals -->
    <view v-if="newArrivals.length" class="section-container">
      <view class="section-header">
        <text class="section-title">新近抵达</text>
      </view>
      
      <view class="arrival-list">
        <view 
          v-for="item in newArrivals" 
          :key="item.id" 
          class="arrival-item"
          @click="navToDetail(item)"
        >
          <view class="arrival-icon-box">
            <FragranceImage :src="item.image" :tone="item.tone" mini />
          </view>
          <view class="arrival-info">
            <text class="brand">{{ item.brand }}</text>
            <text class="name">{{ item.name }}</text>
          </view>
          <text class="price">{{ item.price }}</text>
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import FragranceImage from '../../components/FragranceImage.vue';
import FavoriteHeart from '../../components/FavoriteHeart.vue';
import { request } from '../../utils/request.js';
import { isLoggedIn } from '../../stores/auth.js';
import { fetchCart } from '../../stores/cart.js';
import { loadProfileBundle } from '../../stores/profile.js';
import { fetchFavorites, toggleFavorite } from '../../stores/favorites.js';

const home = ref(null);

const editorChoices = computed(() => home.value?.editorsPick || []);
const newArrivals = computed(() => home.value?.freshArrivals || []);
const featured = computed(() => home.value?.featured || {});
const featuredImage = computed(() => featured.value?.fragrance?.image || featured.value?.image || '');
const featuredTone = computed(() => featured.value?.fragrance?.tone || featured.value?.tone || 'rose');
const recentWhispers = computed(() => home.value?.recentWhispers || []);

async function loadHome() {
  home.value = await request({ url: '/home', auth: false });
}

onShow(async () => {
  if (!isLoggedIn()) {
    uni.reLaunch({ url: '/pages/login/login' });
    return;
  }
  try {
    await Promise.all([loadHome(), fetchCart(), loadProfileBundle(), fetchFavorites()]);
  } catch (e) {
    console.error(e);
  }
});

const clickBell = () => {
  uni.showToast({ title: '今日无新气味提醒', icon: 'none' });
};

const navToFavorites = () => {
  uni.navigateTo({ url: '/pages/favorites/favorites' });
};

const navToSearch = () => {
  uni.navigateTo({ url: '/pages/search/search' });
};

const navToDiscover = () => {
  uni.navigateTo({ url: '/pages/discover/discover' });
};

const navToDetail = (item) => {
  const id = typeof item === 'object' ? item.id : item;
  uni.navigateTo({ url: `/pages/product/product?id=${id}` });
};

const toggleLike = async (item) => {
  await toggleFavorite(item.id);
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

.header-right {
  display: flex;
  gap: 12px;
}

.icon-button {
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.42);
  color: #765d58;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 30px rgba(121, 84, 78, 0.08);
  backdrop-filter: blur(20px);
}

.relative {
  position: relative;
}

.red-badge {
  position: absolute;
  right: 12px;
  top: 12px;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  background-color: #b98586;
}

/* Search bar */
.search-section {
  padding: 28px 24px 0 24px;
}

.search-pill {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 22px; /* 1.35rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.44);
  padding: 14px 16px;
  box-shadow: 0 18px 42px rgba(125, 85, 81, 0.09);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.search-placeholder {
  font-size: 14px;
  font-weight: 300;
  letter-spacing: 0.08em;
  color: #a98d88;
}

/* Featured card section */
.featured-section {
  margin-top: 28px;
  padding: 0 24px;
}

.featured-card {
  position: relative;
  overflow: visible;
  border-radius: 32px; /* 2rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.36);
  padding: 20px;
  box-shadow: 0 28px 70px rgba(125, 82, 78, 0.13);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.featured-gradient-bg {
  position: absolute;
  inset: 0;
  border-radius: 32px;
  background: linear-gradient(to bottom right, rgba(255, 255, 255, 0.5), rgba(247, 223, 227, 0.28), rgba(234, 208, 173, 0.22));
  z-index: 1;
  pointer-events: none;
}

.featured-content {
  position: relative;
  z-index: 10;
  max-width: 58%;
  padding: 8px 0;
  display: flex;
  flex-direction: column;
}

.card-eyebrow {
  font-size: 11px;
  letter-spacing: 0.28em;
  color: #b38f87;
}

.card-title {
  margin-top: 12px;
  font-family: serif;
  font-size: 25px;
  line-height: 1.25;
  letter-spacing: 0.05em;
  color: #4d3936;
}

.card-desc {
  margin-top: 12px;
  font-size: 12px;
  font-weight: 300;
  line-height: 1.5;
  letter-spacing: 0.08em;
  color: #8d706a;
}

.card-button {
  margin-top: 20px;
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 9999px;
  background-color: #7f5c57;
  padding: 10px 16px;
  box-shadow: 0 14px 26px rgba(105, 69, 65, 0.2);
  cursor: pointer;
}

.card-button text {
  font-size: 12px;
  letter-spacing: 0.16em;
  color: #ffffff;
}

.card-button svg {
  color: #ffffff;
}

.featured-bottle-float {
  position: absolute;
  right: -4px;
  bottom: -40px;
  z-index: 20;
}

/* Sections */
.section-container {
  margin-top: 32px;
  padding: 0 24px;
  position: relative;
}

.section-header {
  margin-bottom: 16px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.section-title {
  font-family: serif;
  font-size: 21px;
  letter-spacing: 0.08em;
  color: #473532;
}

.section-link {
  display: flex;
  align-items: center;
  gap: 2px;
  cursor: pointer;
}

.section-link text {
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #a98983;
}

.section-link svg {
  color: #a98983;
}

.section-tag {
  font-family: serif;
  font-size: 12px;
  letter-spacing: 0.18em;
  color: #c4aaa4;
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

/* Product card grid */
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

.heart-icon-button {
  position: absolute;
  right: 12px;
  top: 12px;
  z-index: 20;
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background-color: rgba(255, 255, 255, 0.36);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
  cursor: pointer;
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

/* Arrival list */
.arrival-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.arrival-item {
  display: flex;
  align-items: center;
  gap: 16px;
  border-radius: 24px; /* 1.5rem */
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.34);
  padding: 12px;
  box-shadow: 0 16px 38px rgba(118, 81, 76, 0.08);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}

.arrival-icon-box {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background: linear-gradient(to bottom right, #f6dcdf, #fff8f2);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.arrival-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.arrival-info .brand {
  font-size: 11px;
  letter-spacing: 0.18em;
  color: #b0928e;
}

.arrival-info .name {
  margin-top: 4px;
  font-size: 15px;
  letter-spacing: 0.08em;
  color: #4f3c39;
}

.arrival-item .price {
  font-family: serif;
  font-size: 15px;
  color: #7f5c57;
}
</style>
