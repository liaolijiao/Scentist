<template>
  <PhoneShell :show-nav="false">
    <view class="header-search-bar">
      <view class="search-glass-input">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a98d88" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input
          type="text"
          v-model="searchQuery"
          placeholder="搜索香调、品牌或心情"
          class="search-input-box"
          confirm-type="search"
          :focus="true"
          @confirm="runSearch"
        />
        <view v-if="searchQuery" class="clear-btn" @click="clearSearch">
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8d706a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </view>
      </view>
    </view>

    <view class="search-content">
      <text class="section-subtitle">{{ searchQuery ? '搜索结果' : '热门搜索' }}</text>
      <view v-if="!searchQuery" class="hot-tags-container">
        <view v-for="word in hotWords" :key="word" class="hot-tag" @click="selectHotWord(word)">
          <text>{{ word }}</text>
        </view>
      </view>
      <view v-else-if="results.length > 0" class="product-grid">
        <view
          v-for="item in results"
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
      <view v-else class="empty-state"><text>暂未找到匹配香气</text></view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, watch } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import FragranceImage from '../../components/FragranceImage.vue';
import FavoriteHeart from '../../components/FavoriteHeart.vue';
import { request } from '../../utils/request.js';
import { toggleFavorite, fetchFavorites } from '../../stores/favorites.js';
import { requireLogin } from '../../stores/auth.js';

const searchQuery = ref('');
const results = ref([]);
const hotWords = ref([]);

onShow(async () => {
  if (!requireLogin()) return;
  await fetchFavorites();
  try {
    const categories = await request({ url: '/categories', auth: false });
    hotWords.value = (categories || []).map((c) => c.label);
  } catch (e) {
    hotWords.value = [];
  }
});

async function runSearch() {
  const q = searchQuery.value.trim();
  if (!q) {
    results.value = [];
    return;
  }
  results.value = await request({ url: '/products', data: { q }, auth: false });
}

watch(searchQuery, (val) => {
  if (val.trim()) runSearch();
  else results.value = [];
});

const goBack = () => uni.navigateBack();
const clearSearch = () => { searchQuery.value = ''; };
const selectHotWord = (word) => { searchQuery.value = word; };
const navToDetail = (item) => uni.navigateTo({ url: `/pages/product/product?id=${item.id}` });
const toggleLike = async (item) => { await toggleFavorite(item.id); };
</script>

<style scoped>
.header-search-bar { padding: 48px 24px 0 24px; }
.search-glass-input {
  display: flex; align-items: center; gap: 12px; border-radius: 22px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.52);
  padding: 12px; box-shadow: 0 18px 42px rgba(125,85,81,0.09); backdrop-filter: blur(20px);
}
.back-arrow-btn { width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; border-radius: 9999px; }
.search-input-box {
  flex: 1; min-width: 0; height: 40px; line-height: 40px;
  background: transparent; border: none;
  font-size: 14px; font-weight: 300; letter-spacing: 0.04em; color: #59413e; outline: none;
}
.clear-btn {
  width: 32px; height: 32px; border-radius: 9999px; background-color: rgba(241,216,220,0.6);
  display: flex; align-items: center; justify-content: center;
}
.search-content { margin-top: 32px; padding: 0 24px; }
.section-subtitle { display: block; margin-bottom: 16px; font-size: 11px; letter-spacing: 0.26em; color: #b0928e; }
.hot-tags-container { display: flex; flex-wrap: wrap; gap: 12px; }
.hot-tag {
  border-radius: 9999px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 10px 16px; backdrop-filter: blur(20px);
}
.hot-tag text { font-size: 13px; letter-spacing: 0.1em; color: #80625d; }
.product-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.product-card {
  position: relative; min-height: 260px; overflow: hidden; border-radius: 26px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.38);
  padding: 16px; box-shadow: 0 20px 50px rgba(118,81,76,0.1); backdrop-filter: blur(30px);
}
.card-glass-shading {
  position: absolute; inset: 0 0 auto 0; height: 112px;
  background: linear-gradient(to bottom, rgba(255,255,255,0.5), transparent); pointer-events: none;
}
.product-card :deep(.heart-icon-button) {
  position: absolute; right: 12px; top: 12px; z-index: 20;
}
.heart-icon-button {
  position: absolute; right: 12px; top: 12px; z-index: 20; width: 32px; height: 32px;
  border-radius: 9999px; border: 1px solid rgba(255,255,255,0.65);
  background-color: rgba(255,255,255,0.36); display: flex; align-items: center; justify-content: center;
}
.bottle-display { position: relative; z-index: 10; display: flex; justify-content: center; margin-top: 12px; }
.card-info { position: relative; z-index: 10; margin-top: 16px; display: flex; flex-direction: column; }
.card-info .brand { font-size: 10px; letter-spacing: 0.22em; color: #b6998f; }
.card-info .name { margin-top: 4px; font-size: 16px; font-weight: 500; letter-spacing: 0.08em; color: #4f3c39; }
.card-info .note { margin-top: 8px; min-height: 32px; font-size: 11px; font-weight: 300; line-height: 1.4; letter-spacing: 0.05em; color: #967a74; }
.card-info .price { margin-top: 12px; font-family: serif; font-size: 17px; color: #7f5c57; }
.empty-state {
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.36); padding: 32px; text-align: center; backdrop-filter: blur(20px);
}
.empty-state text { font-size: 13px; letter-spacing: 0.08em; color: #967a74; }
</style>
