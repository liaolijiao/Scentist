<template>
  <view class="login-page">
    <view class="orb orb-1"></view>
    <view class="orb orb-2"></view>

    <view class="hero-block">
      <text class="eyebrow">香学家</text>
      <text class="brand-title font-serif">Scentist</text>
      <text class="brand-sub">登录后香袋、订单与地址将按账号独立保存</text>
    </view>

    <view class="card glass">
      <view class="tab-row">
        <view class="tab-item" :class="{ active: mode === 'login' }" @click="switchMode('login')">登录</view>
        <view class="tab-item" :class="{ active: mode === 'register' }" @click="switchMode('register')">注册</view>
      </view>

      <view class="field">
        <text class="label">用户名</text>
        <input
          v-model="username"
          class="input"
          type="text"
          maxlength="32"
          placeholder="请输入用户名"
          placeholder-class="input-placeholder"
        />
      </view>
      <view class="field">
        <text class="label">密码</text>
        <input
          v-model="password"
          class="input"
          type="password"
          password
          maxlength="64"
          placeholder="请输入密码"
          placeholder-class="input-placeholder"
        />
      </view>
      <view class="field" v-if="mode === 'register'">
        <text class="label">昵称</text>
        <input
          v-model="nickname"
          class="input"
          type="text"
          maxlength="20"
          placeholder="请输入昵称"
          placeholder-class="input-placeholder"
        />
      </view>

      <view class="submit-btn scent-btn" :class="{ 'is-busy': loading }" @click="handleSubmit">
        {{ loading ? '请稍候…' : (mode === 'login' ? '进入香学家' : '注册并进入') }}
      </view>

      <view v-if="disabledReason" class="disabled-banner">
        <text class="disabled-title">香气档案已休眠</text>
        <text class="disabled-reason">{{ disabledReason }}</text>
      </view>

      <view v-else-if="errorMessage" class="error-banner">
        <text>{{ errorMessage }}</text>
      </view>
    </view>

    <text class="foot-note">奈奈臻选 · 沙龙级香氛体验</text>
  </view>
</template>

<script>
import { login, register } from '../../stores/auth.js';
import { loadProfileBundle } from '../../stores/profile.js';
import { fetchCart } from '../../stores/cart.js';
import { fetchFavorites } from '../../stores/favorites.js';

export default {
  data() {
    return {
      mode: 'login',
      username: '',
      password: '',
      nickname: '',
      loading: false,
      disabledReason: '',
      errorMessage: ''
    };
  },
  onShow() {
    const stored = uni.getStorageSync('login_disabled_reason');
    if (stored) {
      this.disabledReason = stored;
      uni.removeStorageSync('login_disabled_reason');
    }
  },
  methods: {
    switchMode(mode) {
      this.mode = mode;
      this.errorMessage = '';
      this.disabledReason = '';
    },
    async handleSubmit() {
      if (!this.username.trim() || !this.password) {
        uni.showToast({ title: '请填写用户名和密码', icon: 'none' });
        return;
      }
      this.loading = true;
      this.disabledReason = '';
      this.errorMessage = '';
      try {
        if (this.mode === 'login') {
          await login(this.username.trim(), this.password);
        } else {
          await register(this.username.trim(), this.password, this.nickname.trim());
        }
        await Promise.all([loadProfileBundle(), fetchCart(), fetchFavorites()]);
        uni.reLaunch({ url: '/pages/index/index' });
      } catch (e) {
        const msg = e?.message || '操作失败，请重试';
        if (e?.code === 'USER_DISABLED' || e?.disabledReason) {
          this.disabledReason = e.disabledReason || msg;
        } else {
          this.errorMessage = msg;
        }
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  position: relative;
  overflow: hidden;
  padding: 120rpx 48rpx 60rpx;
  box-sizing: border-box;
  background: #fff;
}
.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  pointer-events: none;
  opacity: 0.85;
}
.orb-1 {
  top: -80px;
  left: -20%;
  width: 360px;
  height: 360px;
  background: rgba(243, 207, 212, 0.55);
}
.orb-2 {
  right: -20%;
  top: 120px;
  width: 400px;
  height: 300px;
  background: rgba(241, 226, 201, 0.7);
}
.hero-block {
  position: relative;
  z-index: 1;
  margin-bottom: 48rpx;
}
.eyebrow {
  display: block;
  font-size: 22rpx;
  letter-spacing: 0.34em;
  color: #b0928e;
}
.brand-title {
  display: block;
  margin-top: 12rpx;
  font-size: 56rpx;
  font-weight: 600;
  letter-spacing: 0.08em;
  color: #473532;
}
.brand-sub {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  color: #967a74;
  line-height: 1.5;
}
.glass {
  position: relative;
  z-index: 1;
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(24px);
  border-radius: 32rpx;
  padding: 40rpx 36rpx;
  box-shadow: 0 22px 48px rgba(93, 60, 57, 0.12);
}
.tab-row {
  display: flex;
  gap: 16rpx;
  margin-bottom: 36rpx;
}
.tab-item {
  flex: 1;
  text-align: center;
  padding: 12rpx 0;
  border-radius: 9999px;
  font-size: 24rpx;
  color: #a38680;
  background: rgba(255, 255, 255, 0.35);
}
.tab-item.active {
  background: rgba(241, 216, 220, 0.78);
  color: #5a403d;
  font-weight: 500;
}
.field {
  margin-bottom: 28rpx;
}
.label {
  display: block;
  font-size: 22rpx;
  letter-spacing: 0.2em;
  color: #b0928e;
  margin-bottom: 12rpx;
}
.input {
  width: 100%;
  height: 72rpx;
  line-height: 72rpx;
  border-radius: 20rpx;
  border: 1px solid rgba(216, 183, 141, 0.35);
  background: rgba(255, 255, 255, 0.72);
  padding: 0 24rpx;
  font-size: 28rpx;
  color: #473532;
  box-sizing: border-box;
}
.input-placeholder {
  color: #c4a8a3;
  font-size: 28rpx;
}
.submit-btn {
  margin: 8rpx auto 0;
  width: 100%;
  height: 76rpx;
  line-height: 76rpx;
  padding: 0;
  border: none;
  border-radius: 9999px;
  background: #7f5c57;
  color: #fff;
  font-size: 26rpx;
  font-weight: 500;
  letter-spacing: 0.1em;
  box-shadow: 0 12rpx 28rpx rgba(105, 69, 65, 0.18);
}
.submit-btn::after {
  border: none;
}
.disabled-banner {
  margin-top: 24rpx;
  padding: 20rpx;
  border-radius: 16rpx;
  background: rgba(185, 133, 134, 0.15);
}
.disabled-title {
  display: block;
  font-size: 26rpx;
  color: #7f5c57;
  font-weight: 500;
}
.disabled-reason {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #967a74;
}
.error-banner {
  margin-top: 24rpx;
  padding: 20rpx;
  border-radius: 16rpx;
  background: rgba(185, 133, 134, 0.12);
  font-size: 24rpx;
  line-height: 1.5;
  color: #7f5c57;
  text-align: center;
}
.foot-note {
  display: block;
  position: relative;
  z-index: 1;
  margin-top: 48rpx;
  text-align: center;
  font-size: 22rpx;
  letter-spacing: 0.22em;
  color: #b0928e;
}
.font-serif {
  font-family: 'Noto Serif SC', serif;
}
</style>
