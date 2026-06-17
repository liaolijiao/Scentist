<template>
  <view class="phone-shell-container" :style="customStyle">
    <view class="glow-orb orb-1"></view>
    <view class="glow-orb orb-2"></view>
    <view class="glow-orb orb-3"></view>

    <view class="shell-content">
      <slot></slot>
    </view>

    <view class="bottom-nav-floating" v-if="showNav">
      <view
        v-for="item in navItems"
        :key="item.label"
        :class="['nav-item', activeTab === item.to ? 'active' : '']"
        @click="navigate(item.to)"
      >
        <view class="nav-icon-wrapper">
          <svg v-if="item.label === '首页'" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="activeTab === item.to ? 2 : 1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <svg v-else-if="item.label === '发现'" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="activeTab === item.to ? 2 : 1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
          <svg v-else-if="item.label === '香袋'" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="activeTab === item.to ? 2 : 1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
          <svg v-else-if="item.label === '我的'" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="activeTab === item.to ? 2 : 1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>
        </view>
        <text class="nav-label" v-if="activeTab === item.to">{{ item.label }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  showNav: { type: Boolean, default: true },
  activeTab: { type: String, default: '/pages/index/index' },
  customStyle: { type: Object, default: () => ({}) }
});

const navItems = [
  { label: '首页', to: '/pages/index/index' },
  { label: '发现', to: '/pages/discover/discover' },
  { label: '香袋', to: '/pages/cart/cart' },
  { label: '我的', to: '/pages/profile/profile' }
];

const navigate = (to) => {
  if (props.activeTab === to) return;
  uni.switchTab({
    url: to,
    fail: () => {
      uni.navigateTo({ url: to });
    }
  });
};
</script>

<style scoped>
.phone-shell-container {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  background-color: #ffffff;
  color: #140502;
  font-family: 'Noto Sans SC', sans-serif;
  display: flex;
  flex-direction: column;
}

.shell-content {
  position: relative;
  z-index: 10;
  flex: 1;
  width: 100%;
  max-width: 430px;
  margin: 0 auto;
  box-sizing: border-box;
  padding-bottom: 120px;
}

.glow-orb {
  position: absolute;
  border-radius: 9999px;
  pointer-events: none;
  filter: blur(80px);
  z-index: 1;
  opacity: 0.85;
}

.orb-1 {
  top: -112px;
  left: -35%;
  width: 320px;
  height: 320px;
  background-color: rgba(243, 207, 212, 0.55);
}

.orb-2 {
  right: -35%;
  top: 192px;
  width: 384px;
  height: 288px;
  background-color: rgba(241, 226, 201, 0.7);
}

.orb-3 {
  bottom: 96px;
  left: -25%;
  width: 288px;
  height: 288px;
  background-color: rgba(247, 221, 225, 0.45);
}

.bottom-nav-floating {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 99;
  width: calc(100% - 48px);
  max-width: 382px;
  display: flex;
  align-items: center;
  justify-content: space-around;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.55);
  padding: 8px 12px;
  box-shadow: 0 22px 48px rgba(93, 60, 57, 0.16);
  backdrop-filter: blur(20px);
  box-sizing: border-box;
}

.nav-item {
  display: flex;
  height: 48px;
  min-width: 64px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 9999px;
  padding: 0 12px;
  transition: all 0.25s ease;
  color: #a38680;
  cursor: pointer;
}

.nav-item.active {
  background-color: rgba(241, 216, 220, 0.78);
  color: #5a403d;
}

.nav-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-label {
  font-size: 12px;
  letter-spacing: 0.12em;
  font-weight: 500;
}
</style>
