<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">会员专属</text>
          <text class="title">{{ focusTab === 'owned' ? '我的礼遇' : '可领礼遇' }}</text>
        </view>
      </view>
    </view>

    <view class="list-section">
      <view v-if="focusTab === 'owned'">
        <view v-if="claimedCoupons.length" class="group-block">
          <text class="group-label">我拥有的</text>
          <view class="perk-stack">
            <view v-for="item in claimedCoupons" :key="item.id" class="perk-card claimed">
              <view class="perk-amount">
                <text class="amount-val">¥{{ item.amountLabel }}</text>
                <text class="amount-threshold">满 ¥{{ item.thresholdLabel }} 可用</text>
              </view>
              <view class="perk-meta">
                <text class="perk-name">{{ item.name }}</text>
                <text class="perk-expiry">有效期至 {{ item.expiry }}</text>
              </view>
              <view class="claimed-tag"><text>已拥有</text></view>
            </view>
          </view>
        </view>
        <view v-else-if="!loading" class="empty-state">
          <text>暂无已拥有的礼遇</text>
        </view>
      </view>

      <view v-else>
        <view v-if="availableCoupons.length" class="group-block">
          <text class="group-label">可领礼遇</text>
          <view class="perk-stack">
            <view v-for="item in availableCoupons" :key="item.id" class="perk-card">
              <view class="perk-amount">
                <text class="amount-val">¥{{ item.amountLabel }}</text>
                <text class="amount-threshold">满 ¥{{ item.thresholdLabel }} 可用</text>
              </view>
              <view class="perk-meta">
                <text class="perk-name">{{ item.name }}</text>
                <text class="perk-expiry">有效期至 {{ item.expiry }}</text>
              </view>
              <view class="claim-btn scent-btn" @click="handleClaim(item.id)">领取</view>
            </view>
          </view>
        </view>
        <view v-else-if="!loading" class="empty-state">
          <text>暂无可领取的礼遇</text>
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { safeNavigateBack } from '../../utils/nav.js';
import { requireLogin } from '../../stores/auth.js';
import { profileStore, loadProfileBundle, claimCoupon } from '../../stores/profile.js';

const loading = ref(true);
const focusTab = ref('available');

function syncTabFromRoute() {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1];
  const tab = current?.options?.tab;
  focusTab.value = tab === 'owned' ? 'owned' : 'available';
}

onLoad((options) => {
  focusTab.value = options?.tab === 'owned' ? 'owned' : 'available';
});

function formatYuan(cents) {
  return (Number(cents || 0) / 100).toLocaleString('zh-CN', { maximumFractionDigits: 0 });
}

const displayCoupons = computed(() =>
  profileStore.coupons.map((c) => ({
    ...c,
    amountLabel: formatYuan(c.value),
    thresholdLabel: formatYuan(c.threshold),
    expiry: c.expiry || '—'
  }))
);

const availableCoupons = computed(() => displayCoupons.value.filter((c) => !c.claimed));
const claimedCoupons = computed(() => displayCoupons.value.filter((c) => c.claimed));

onShow(async () => {
  if (!requireLogin()) return;
  syncTabFromRoute();
  loading.value = true;
  try {
    await loadProfileBundle();
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
});

const goBack = () => safeNavigateBack('/pages/profile/profile');

async function handleClaim(id) {
  try {
    await claimCoupon(id);
    uni.showToast({ title: '礼遇已领取', icon: 'success' });
  } catch (e) {
    console.error(e);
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
.title {
  margin-top: 4px; font-family: serif; font-size: 26px; font-weight: 600;
  letter-spacing: 0.08em; color: #473532;
}
.list-section { margin-top: 28px; padding: 0 24px 32px; display: flex; flex-direction: column; gap: 24px; }
.group-label { display: block; margin-bottom: 12px; font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.perk-stack { display: flex; flex-direction: column; gap: 12px; }
.perk-card {
  display: flex; align-items: center; gap: 14px;
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 16px 18px;
  box-shadow: 0 18px 46px rgba(118,81,76,0.1); backdrop-filter: blur(30px);
}
.perk-card.claimed { opacity: 0.82; }
.perk-amount {
  flex-shrink: 0; width: 72px; display: flex; flex-direction: column; align-items: center;
  border-right: 1px dashed rgba(176,146,142,0.35); padding-right: 14px;
}
.amount-val { font-family: serif; font-size: 22px; color: #7f5c57; }
.amount-threshold { margin-top: 4px; font-size: 9px; letter-spacing: 0.04em; color: #b0928e; text-align: center; line-height: 1.4; }
.perk-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.perk-name { font-size: 14px; letter-spacing: 0.06em; color: #473532; }
.perk-expiry { font-size: 11px; letter-spacing: 0.04em; color: #967a74; }
.claim-btn {
  flex-shrink: 0; height: 32px; padding: 0 14px; border-radius: 9999px;
  background-color: #7f5c57; color: #fff; font-size: 12px; letter-spacing: 0.08em;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8px 18px rgba(105,69,65,0.16);
}
.claimed-tag {
  flex-shrink: 0; border-radius: 9999px; background-color: rgba(241,216,220,0.55);
  padding: 6px 12px;
}
.claimed-tag text { font-size: 11px; letter-spacing: 0.08em; color: #967a74; }
.empty-state {
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.36); padding: 40px 24px; text-align: center;
  backdrop-filter: blur(20px);
}
.empty-state text { font-size: 13px; letter-spacing: 0.06em; color: #967a74; line-height: 1.6; }
</style>
