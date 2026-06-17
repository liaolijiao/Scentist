<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">会员香氛卡</text>
          <text class="title">充值</text>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="form-card">
        <view class="balance-block">
          <text class="balance-label">当前余额</text>
          <text class="balance-val">¥ {{ balanceLabel }}</text>
        </view>

        <view class="input-group">
          <text class="field-label">快捷充值</text>
          <view class="preset-row">
            <view
              v-for="amount in presets"
              :key="amount"
              :class="['preset-btn', selectedAmount === amount ? 'active' : '']"
              @click="selectPreset(amount)"
            >
              <text>¥{{ amount }}</text>
            </view>
          </view>
        </view>

        <view class="input-group">
          <text class="field-label">自定义金额</text>
          <input
            v-model="customAmount"
            type="digit"
            class="field-input"
            placeholder="输入充值金额"
            @input="onCustomInput"
          />
        </view>

        <view
          :class="['save-btn', 'scent-btn', submitting || !rechargeAmount ? 'is-disabled' : '']"
          @click="!submitting && rechargeAmount && submitRecharge()"
        >
          {{ submitting ? '充值中…' : `确认充值 ¥${rechargeAmount || 0}` }}
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { authStore, requireLogin } from '../../stores/auth.js';
import { loadProfileBundle, rechargeBalance } from '../../stores/profile.js';
import { configStore, loadAppConfig } from '../../stores/config.js';
import { safeNavigateBack } from '../../utils/nav.js';

const selectedAmount = ref(null);
const customAmount = ref('');
const submitting = ref(false);

const presets = computed(() => configStore.rechargePresets || [50, 100, 200, 500]);
const balanceLabel = computed(() => {
  const bal = Number(authStore.user?.balance ?? 0);
  return bal.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
});
const rechargeAmount = computed(() => {
  if (customAmount.value) {
    const val = parseFloat(String(customAmount.value).trim());
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  }
  return selectedAmount.value || 0;
});

onShow(async () => {
  if (!requireLogin()) return;
  if (!configStore.loaded) await loadAppConfig();
  await loadProfileBundle();
  if (!selectedAmount.value && !customAmount.value) {
    selectedAmount.value = presets.value[1] || presets.value[0] || 100;
  }
});

const goBack = () => safeNavigateBack('/pages/profile/profile');

function selectPreset(amount) {
  selectedAmount.value = amount;
  customAmount.value = '';
}

function onCustomInput() {
  selectedAmount.value = null;
}

async function submitRecharge() {
  const amount = rechargeAmount.value;
  if (!amount || submitting.value) return;
  submitting.value = true;
  try {
    await rechargeBalance(amount);
    uni.showToast({ title: '充值成功', icon: 'success' });
    setTimeout(() => safeNavigateBack('/pages/profile/profile'), 600);
  } catch (e) {
    console.error(e);
  } finally {
    submitting.value = false;
  }
}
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
.title { margin-top: 4px; font-family: serif; font-size: 26px; font-weight: 600; letter-spacing: 0.08em; color: #473532; }
.form-section { margin-top: 32px; padding: 0 24px 32px; }
.form-card {
  border-radius: 32px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 24px;
  box-shadow: 0 24px 64px rgba(118,81,76,0.11); backdrop-filter: blur(30px);
}
.balance-block {
  text-align: center; padding-bottom: 24px; margin-bottom: 24px;
  border-bottom: 1px solid rgba(216,183,141,0.2);
}
.balance-label { display: block; font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.balance-val {
  display: block; margin-top: 10px; font-family: serif; font-size: 36px; color: #7f5c57;
}
.input-group { margin-bottom: 20px; display: flex; flex-direction: column; gap: 12px; }
.field-label { font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.preset-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.preset-btn {
  height: 44px; border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.36);
  display: flex; align-items: center; justify-content: center;
}
.preset-btn text { font-family: serif; font-size: 18px; color: #6f514c; }
.preset-btn.active {
  background-color: rgba(241,216,220,0.75);
  border-color: rgba(185,133,134,0.45);
  box-shadow: 0 10px 22px rgba(164,111,111,0.12);
}
.field-input {
  width: 100%; border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.36);
  padding: 12px 16px; font-size: 14px; letter-spacing: 0.08em; color: #5f4945;
  outline: none; backdrop-filter: blur(20px); box-sizing: border-box;
}
.save-btn {
  width: 100%; height: 44px; margin-top: 8px;
  border-radius: 9999px; background-color: #7f5c57;
  font-size: 14px; letter-spacing: 0.1em; color: #ffffff;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 12px 28px rgba(105,69,65,0.2);
}
.save-btn.is-disabled { opacity: 0.55; }
</style>
