<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">香学家</text>
          <text class="title">我的收藏</text>
        </view>
      </view>
    </view>

    <view class="search-section" @click="navToSearch">
      <view class="search-pill">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a98d88" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <text class="search-placeholder">搜索香调、品牌或心情</text>
      </view>
    </view>

    <view class="section-container">
      <view v-if="favoriteProducts.length" class="product-grid">
        <view
          v-for="item in favoriteProducts"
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
      <view v-else class="empty-state">
        <text class="empty-title">还没有收藏香气</text>
        <text class="empty-desc">在首页或发现页点亮心形，收藏会出现在这里</text>
        <view class="empty-btn scent-btn" @click="navToDiscover">去发现</view>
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
import { safeNavigateBack } from '../../utils/nav.js';
import { toggleFavorite, fetchFavorites, isFavorite } from '../../stores/favorites.js';
import { requireLogin } from '../../stores/auth.js';

const products = ref([]);

const favoriteProducts = computed(() => products.value.filter((item) => isFavorite(item.id)));

onShow(async () => {
  if (!requireLogin()) return;
  await fetchFavorites();
  products.value = await request({ url: '/products', auth: false });
});

const goBack = () => safeNavigateBack('/pages/profile/profile');
const navToSearch = () => uni.navigateTo({ url: '/pages/search/search' });
const navToDiscover = () => uni.navigateTo({ url: '/pages/discover/discover' });
const navToDetail = (item) => uni.navigateTo({ url: `/pages/product/product?id=${item.id}` });
const toggleLike = async (item) => { await toggleFavorite(item.id); };
</script>

<style scoped>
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
}
.title-meta { display: flex; flex-direction: column; }
.title-meta .eyebrow { font-size: 11px; letter-spacing: 0.34em; color: #b0928e; }
.title-meta .title {
  margin-top: 4px;
  font-family: serif;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #473532;
}
.search-section { padding: 28px 24px 0 24px; }
.search-pill {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 22px;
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
.section-container { margin-top: 28px; padding: 0 24px 32px; }
.product-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}
.product-card {
  position: relative;
  min-height: 260px;
  overflow: hidden;
  border-radius: 26px;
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
.card-info .brand { font-size: 10px; letter-spacing: 0.22em; color: #b6998f; }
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
.empty-state {
  margin-top: 48px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}
.empty-title {
  font-family: serif;
  font-size: 20px;
  color: #473532;
}
.empty-desc {
  font-size: 13px;
  line-height: 1.6;
  color: #967a74;
  max-width: 240px;
}
.empty-btn {
  margin-top: 12px;
  border-radius: 9999px;
  background-color: #7f5c57;
  padding: 10px 24px;
  color: #fff;
  font-size: 13px;
  letter-spacing: 0.12em;
}
</style>
