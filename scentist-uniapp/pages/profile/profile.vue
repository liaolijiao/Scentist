<template>
  <PhoneShell show-nav active-tab="/pages/profile/profile">
    <view class="header-container">
      <view class="header-left">
        <text class="eyebrow">香学家</text>
        <text class="title">我的</text>
      </view>
    </view>

    <view class="profile-card-section">
      <view class="profile-card">
        <view class="profile-header-row">
          <view class="avatar-box">
            <image v-if="avatarUrl" :src="avatarUrl" class="avatar-img" mode="aspectFill" />
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="#6f514c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          </view>
          <view class="user-meta">
            <view class="meta-badge-row">
              <text class="vip-tag">会员</text>
              <view class="edit-link" @click="navToEdit">修改</view>
            </view>
            <text class="user-name">{{ displayName }}的香气档案</text>
          </view>
        </view>
        <view class="stats-row">
          <view class="stat-cell" @click="navToRecharge">
            <text class="stat-val stat-val-compact">¥{{ walletLabel }}</text>
            <text class="stat-lbl">香氛卡</text>
          </view>
          <view class="stat-cell">
            <text class="stat-val">{{ trialCount }}</text>
            <text class="stat-lbl">试香</text>
          </view>
          <view class="stat-cell" @click="navToOwnedPerks">
            <text class="stat-val">{{ ownedPerkCount }}</text>
            <text class="stat-lbl">礼遇</text>
          </view>
          <view class="stat-cell" @click="navToOrders">
            <text class="stat-val">{{ orderCount }}</text>
            <text class="stat-lbl">订单</text>
          </view>
        </view>
      </view>
    </view>

    <view class="submenu-section">
      <view class="submenu-list">
        <view
          v-for="item in submenuItems"
          :key="item.label"
          class="submenu-item"
          @click="navigateMenu(item.to)"
        >
          <text class="submenu-label">{{ item.label }}</text>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#b0928e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </view>
      </view>
      <view class="logout-btn scent-btn" @click="logout">退出登录</view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { authStore, logout, requireLogin } from '../../stores/auth.js';
import { loadProfileBundle, profileStore } from '../../stores/profile.js';

const submenuItems = [
  { label: '可领礼遇', to: '/pages/perks/perks?tab=available' },
  { label: '我的收藏', to: '/pages/favorites/favorites' },
  { label: '试香订阅', to: '/pages/subscription/subscription' },
  { label: '地址管理', to: '/pages/addresses/addresses' },
  { label: '专属顾问', to: '/pages/advisor/advisor' }
];

const displayName = computed(() => authStore.user?.nickname || authStore.user?.display_name || '会员');
const avatarUrl = computed(() => authStore.user?.avatar || '');
const walletLabel = computed(() => {
  const bal = Number(authStore.user?.balance ?? 0);
  return bal.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
});
const trialCount = computed(() => authStore.user?.trial_count ?? 0);
const orderCount = computed(() => profileStore.orders.length || authStore.user?.order_count || 0);
const ownedPerkCount = computed(() => {
  const claimed = profileStore.coupons.filter((c) => c.claimed).length;
  if (claimed) return claimed;
  return Number(authStore.user?.coupon_count) || 0;
});

onShow(async () => {
  if (!requireLogin()) return;
  try {
    await loadProfileBundle();
  } catch (e) {
    console.error(e);
  }
});

const navToEdit = () => uni.navigateTo({ url: '/pages/profile/edit' });
const navToRecharge = () => uni.navigateTo({ url: '/pages/recharge/recharge' });
const navToOwnedPerks = () => uni.navigateTo({ url: '/pages/perks/perks?tab=owned' });
const navToOrders = () => uni.navigateTo({ url: '/pages/orders/orders' });
const navigateMenu = (to) => uni.navigateTo({ url: to });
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
  margin-top: 4px; font-family: serif; font-size: 30px; font-weight: 600;
  letter-spacing: 0.08em; color: #473532;
}
.profile-card-section { margin-top: 28px; padding: 0 24px; }
.profile-card {
  border-radius: 32px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 24px;
  box-shadow: 0 24px 64px rgba(118,81,76,0.11); backdrop-filter: blur(30px);
}
.profile-header-row { display: flex; gap: 16px; align-items: center; }
.avatar-box {
  width: 64px; height: 64px; border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(241,216,220,0.65);
  display: flex; align-items: center; justify-content: center;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.06);
  flex-shrink: 0; overflow: hidden;
}
.avatar-img { width: 100%; height: 100%; }
.user-meta { flex: 1; min-width: 0; }
.meta-badge-row { display: flex; align-items: center; gap: 10px; }
.vip-tag {
  border-radius: 9999px; background-color: rgba(234,208,173,0.55);
  padding: 4px 10px; font-size: 10px; letter-spacing: 0.14em; color: #6a5040;
}
.edit-link { font-size: 11px; letter-spacing: 0.12em; color: #b0928e; }
.user-name {
  display: block; margin-top: 8px; font-family: serif; font-size: 20px;
  letter-spacing: 0.06em; color: #473532;
}
.stats-row {
  margin-top: 24px; display: flex; flex-direction: row; gap: 8px;
}
.stat-cell {
  flex: 1; min-width: 0; border-radius: 20px; border: 1px solid rgba(255,255,255,0.65);
  background-color: rgba(255,255,255,0.32); padding: 12px 4px; text-align: center;
}
.stat-val { display: block; font-family: serif; font-size: 22px; color: #7f5c57; }
.stat-val-compact { font-size: 18px; letter-spacing: 0.02em; }
.stat-lbl { display: block; margin-top: 4px; font-size: 9px; letter-spacing: 0.1em; color: #b0928e; }
.submenu-section { margin-top: 28px; padding: 0 24px 32px; }
.submenu-list {
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.36); overflow: hidden;
  backdrop-filter: blur(30px);
}
.submenu-item {
  display: flex; justify-content: space-between; align-items: center;
  padding: 18px 20px; border-bottom: 1px solid rgba(216,183,141,0.15);
}
.submenu-item:last-child { border-bottom: none; }
.submenu-label { font-size: 14px; letter-spacing: 0.1em; color: #59413e; }
.logout-btn {
  width: 100%; height: 44px; margin-top: 20px; border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.34);
  font-size: 13px; letter-spacing: 0.08em; color: #967a74;
}
</style>
