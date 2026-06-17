<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">每月香气计划</text>
          <text class="title">试香订阅</text>
        </view>
      </view>
    </view>

    <view class="list-section">
      <view class="list-card">
        <text class="card-eyebrow">每月香气计划</text>
        <text class="card-title">试香订阅</text>

        <view v-if="loading" class="loading-text">加载中…</view>
        <view v-else class="items-stack">
          <view v-for="item in subscriptionItems" :key="item" class="item-pill">
            <text>{{ item }}</text>
          </view>
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { request } from '../../utils/request.js';
import { safeNavigateBack } from '../../utils/nav.js';

const plan = ref(null);
const loading = ref(true);

const subscriptionItems = computed(() => {
  if (!plan.value) return [];
  return [
    plan.value.current_theme,
    plan.value.next_preview,
    plan.value.preference_hint
  ].filter(Boolean);
});

async function loadPlan() {
  loading.value = true;
  try {
    plan.value = await request({ url: '/subscription', auth: false });
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

onShow(loadPlan);

const goBack = () => safeNavigateBack('/pages/profile/profile');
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
.eyebrow { font-size: 11px; letter-spacing: 0.34em; color: #b0928e; }
.title {
  margin-top: 4px;
  font-family: serif;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #473532;
}
.list-section { margin-top: 32px; padding: 0 24px; }
.list-card {
  border-radius: 32px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.38);
  padding: 24px;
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
.loading-text {
  margin-top: 20px;
  font-size: 13px;
  color: #967a74;
}
.items-stack {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.item-pill {
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.34);
  padding: 16px;
  backdrop-filter: blur(20px);
  box-sizing: border-box;
}
.item-pill text {
  font-size: 13px;
  line-height: 1.6;
  letter-spacing: 0.08em;
  color: #5f4945;
}
</style>
