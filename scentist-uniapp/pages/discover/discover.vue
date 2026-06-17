<template>
  <PhoneShell show-nav active-tab="/pages/discover/discover">
    <view class="header-container">
      <view class="header-left">
        <text class="eyebrow">香学家</text>
        <text class="title">发现</text>
      </view>
    </view>

    <view class="search-section" @click="navToSearch">
      <view class="search-pill">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a98d88" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <text class="search-placeholder">搜索香调、品牌或心情</text>
      </view>
    </view>

    <view class="scent-map-section">
      <view class="scent-map-card">
        <text class="card-eyebrow">香调地图</text>
        <text class="card-title">按气味性格筛选</text>

        <view v-if="categories.length" class="tags-container">
          <view
            v-for="cat in categoryOptions"
            :key="cat.key"
            :class="['note-tag', activeKey === cat.key ? 'active' : '']"
            @click="selectCategory(cat)"
          >
            <text>{{ cat.label }}</text>
          </view>
        </view>
        <text v-else class="empty-tags">暂无香调分类，请在 Studio 后台维护</text>
      </view>
    </view>

    <view class="section-container">
      <view class="section-header">
        <text class="section-title">探索结果</text>
        <text v-if="loading" class="section-meta">加载中…</text>
      </view>

      <view v-if="products.length" class="product-grid">
        <view
          v-for="item in products"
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
      <view v-else-if="!loading" class="empty-state">
        <text>该香调下暂无香氛</text>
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
import { toggleFavorite, fetchFavorites } from '../../stores/favorites.js';
import { requireLogin } from '../../stores/auth.js';

const products = ref([]);
const categories = ref([]);
const activeKey = ref('all');
const loading = ref(false);

const categoryOptions = computed(() => [
  { key: 'all', label: '全部', noteId: null },
  ...categories.value.map((c) => ({ key: String(c.id), label: c.label, noteId: c.id }))
]);

async function loadProducts(cat = null) {
  loading.value = true;
  try {
    const params = cat?.noteId
      ? { note_id: cat.noteId, tag: cat.label }
      : {};
    products.value = await request({ url: '/products', data: params, auth: false });
  } catch (e) {
    console.error(e);
    products.value = [];
  } finally {
    loading.value = false;
  }
}

async function bootstrap() {
  if (!requireLogin()) return;
  await fetchFavorites();
  try {
    categories.value = await request({ url: '/categories', auth: false });
  } catch (e) {
    console.error(e);
    categories.value = [];
  }
  const current = categoryOptions.value.find((c) => c.key === activeKey.value);
  await loadProducts(current?.key === 'all' ? null : current);
}

onShow(bootstrap);

const selectCategory = async (cat) => {
  activeKey.value = cat.key;
  await loadProducts(cat.key === 'all' ? null : cat);
};

const navToSearch = () => uni.navigateTo({ url: '/pages/search/search' });
const navToDetail = (item) => uni.navigateTo({ url: `/pages/product/product?id=${item.id}` });
const toggleLike = async (item) => { await toggleFavorite(item.id); };
</script>

<style scoped>
.header-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 48px 24px 0 24px;
}
.header-left { display: flex; flex-direction: column; }
.header-left .eyebrow { font-size: 11px; letter-spacing: 0.34em; color: #b0928e; }
.header-left .title {
  margin-top: 4px;
  font-family: serif;
  font-size: 30px;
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
.scent-map-section { margin-top: 28px; padding: 0 24px; }
.scent-map-card {
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 20px;
  box-shadow: 0 24px 64px rgba(118, 81, 76, 0.11);
  backdrop-filter: blur(30px);
  box-sizing: border-box;
}
.card-eyebrow { font-size: 11px; letter-spacing: 0.28em; color: #b0928e; }
.card-title {
  display: block;
  margin-top: 8px;
  font-family: serif;
  font-size: 24px;
  letter-spacing: 0.06em;
  color: #473532;
}
.tags-container { margin-top: 20px; display: flex; flex-wrap: wrap; gap: 10px; }
.empty-tags {
  display: block;
  margin-top: 20px;
  font-size: 12px;
  color: #967a74;
}
.note-tag {
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background-color: rgba(255, 255, 255, 0.32);
  padding: 8px 16px;
  backdrop-filter: blur(20px);
}
.note-tag.active {
  border-color: rgba(216, 183, 141, 0.5);
  background-color: rgba(241, 216, 220, 0.7);
}
.note-tag text { font-size: 12px; letter-spacing: 0.12em; color: #9b807c; }
.note-tag.active text { color: #59413e; font-weight: 500; }
.section-container { margin-top: 32px; padding: 0 24px 32px; }
.section-header {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.section-title {
  font-family: serif;
  font-size: 21px;
  letter-spacing: 0.08em;
  color: #473532;
}
.section-meta { font-size: 11px; color: #b0928e; }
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
  border-radius: 24px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.36);
  padding: 32px;
  text-align: center;
}
.empty-state text { font-size: 13px; color: #967a74; }
</style>
