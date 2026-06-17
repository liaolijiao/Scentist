<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">香学家</text>
          <text class="title">我的订单</text>
        </view>
      </view>
    </view>

    <view class="tabs-container">
      <scroll-view class="tabs-scroll" scroll-x="true" show-scrollbar="false">
        <view class="tabs-wrapper">
          <view
            v-for="tab in tabs"
            :key="tab"
            :class="['tab-btn', activeTab === tab ? 'active' : '']"
            @click="selectTab(tab)"
          >{{ tab }}</view>
        </view>
      </scroll-view>
    </view>

    <view class="orders-list-section">
      <view class="orders-stack" v-if="filteredOrders.length > 0">
        <view v-for="order in filteredOrders" :key="order.id" class="order-card">
          <view class="order-header">
            <view class="order-meta">
              <text class="order-id">订单编号 {{ order.id }}</text>
              <text class="order-time">交易时间 {{ order.time }}</text>
            </view>
            <view class="order-status-badge"><text>{{ order.status }}</text></view>
          </view>
          <view class="order-body" @click="navToDetail(order)">
            <view class="bottle-display">
              <FragranceImage :src="order.product.image" :tone="order.product.tone" small />
            </view>
            <view class="item-meta">
              <text class="brand">{{ order.product.brand }}</text>
              <text class="name">{{ order.product.name }}</text>
              <text class="note">{{ order.product.note }}</text>
              <text class="spec">规格 {{ order.product.ml }} · 数量 x{{ order.count }}</text>
            </view>
          </view>
          <view class="order-billing-detail">
            <view class="billing-row">
              <text class="lbl">支付金额</text>
              <text class="val">{{ order.pay }}</text>
            </view>
            <text class="shipping-address">收货地址：{{ order.address }}</text>
          </view>
          <view class="order-actions">
            <view v-if="order.reviewed" class="reviewed-tag"><text>已评价</text></view>
            <view v-if="order.afterSaleLabel" class="aftersale-tag"><text>{{ order.afterSaleLabel }}</text></view>
            <view v-if="order.canCancel" class="btn-secondary scent-btn" @click="handleCancel(order)">取消订单</view>
            <view v-if="order.canApplyAfterSale" class="btn-secondary scent-btn" @click="openAfterSale(order)">申请售后</view>
            <view v-if="order.showPrimaryAction" class="btn-primary scent-btn" @click="triggerAction(order)">{{ order.action }}</view>
          </view>
        </view>
      </view>
      <view v-else class="empty-state"><text>暂无对应状态的订单</text></view>
    </view>

    <view v-if="afterSaleOrder" class="form-overlay">
      <view class="form-mask" @click="closeAfterSale"></view>
      <view class="form-card" @click.stop>
        <text class="form-title">申请售后</text>
        <text class="form-subtitle">{{ afterSaleOrder.product.name }} · 订单 {{ afterSaleOrder.id }}</text>
        <textarea
          v-model="afterSaleReason"
          class="reason-input"
          placeholder="请描述售后原因，如商品破损、错发漏发等"
          maxlength="200"
        />
        <view class="form-actions">
          <view class="btn-secondary scent-btn form-btn" @click="closeAfterSale">取消</view>
          <view class="btn-primary scent-btn form-btn" @click="submitAfterSale">提交申请</view>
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
import { safeNavigateBack } from '../../utils/nav.js';
import { requireLogin } from '../../stores/auth.js';
import {
  loadProfileBundle,
  profileStore,
  payOrder,
  cancelOrder,
  receiveOrder,
  applyAfterSales,
  promptInsufficientBalance,
  refreshBalance
} from '../../stores/profile.js';
import { authStore } from '../../stores/auth.js';

const activeTab = ref('全部');
const tabs = ['全部', '待付款', '待发货', '待收货', '已完成'];
const afterSaleOrder = ref(null);
const afterSaleReason = ref('');

const AFTER_SALE_STATUSES = ['待收货', '已完成'];

function afterSaleForOrder(orderId) {
  return profileStore.afterSales.find((a) => a.order_id === orderId);
}

function actionLabel(o) {
  if (o.status === '待付款') return '去支付';
  if (o.status === '待发货') return '提醒发货';
  if (o.status === '待收货') return '确认收货';
  if (o.status === '已完成') return o.can_review ? '写香评' : '再次购买';
  return '查看详情';
}

const displayOrders = computed(() =>
  profileStore.orders.map((o) => {
    const afterSale = afterSaleForOrder(o.id);
    const canCancel = o.status === '待付款' || o.status === '待发货';
    const canApplyAfterSale = AFTER_SALE_STATUSES.includes(o.status) && !afterSale;
    return {
      id: o.id,
      status: o.status,
      time: o.created_at,
      pay: `¥ ${parseFloat(o.price || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 })}`,
      address: o.address,
      count: o.quantity || 1,
      raw: o,
      can_review: !!o.can_review,
      reviewed: !!o.reviewed,
      canCancel,
      canApplyAfterSale,
      afterSaleLabel: afterSale
        ? afterSale.status === '处理中'
          ? '售后处理中'
          : afterSale.status === '已完成'
            ? '售后已完成'
            : '已申请售后'
        : '',
      showPrimaryAction: o.status !== '已取消',
      product: {
        brand: o.brand || '香学家',
        name: o.name,
        note: o.note || o.spec,
        tone: o.tone || 'rose',
        ml: o.spec,
        image: o.image || '',
        id: o.product_id
      },
      action: actionLabel(o)
    };
  })
);

const filteredOrders = computed(() => {
  if (activeTab.value === '全部') return displayOrders.value;
  return displayOrders.value.filter((order) => order.status === activeTab.value);
});

onShow(async () => {
  if (!requireLogin()) return;
  await loadProfileBundle();
});

const selectTab = (tab) => { activeTab.value = tab; };
const goBack = () => safeNavigateBack('/pages/profile/profile');

const navToDetail = (order) => {
  uni.showToast({ title: order.product.name, icon: 'none' });
};

const handleCancel = (order) => {
  const refundHint = order.status === '待发货' ? '款项将退回香氛卡。' : '';
  uni.showModal({
    title: '取消订单',
    content: `确定取消订单 ${order.id} 吗？${refundHint}`,
    success: async (res) => {
      if (!res.confirm) return;
      await cancelOrder(order.id);
      await loadProfileBundle();
      uni.showToast({ title: '订单已取消', icon: 'none' });
    }
  });
};

const openAfterSale = (order) => {
  afterSaleOrder.value = order;
  afterSaleReason.value = '';
};

const closeAfterSale = () => {
  afterSaleOrder.value = null;
  afterSaleReason.value = '';
};

const submitAfterSale = async () => {
  if (!afterSaleOrder.value) return;
  const reason = afterSaleReason.value.trim();
  if (!reason) {
    uni.showToast({ title: '请填写售后原因', icon: 'none' });
    return;
  }
  try {
    await applyAfterSales(afterSaleOrder.value.id, reason);
    closeAfterSale();
    uni.showToast({ title: '售后申请已提交', icon: 'success' });
  } catch (e) {
    console.error(e);
  }
};

const triggerAction = async (order) => {
  try {
    if (order.status === '待付款') {
      await refreshBalance();
      const total = parseFloat(order.raw?.price || 0) * (order.count || 1);
      const balance = Number(authStore.user?.balance ?? 0);
      if (balance < total) {
        promptInsufficientBalance(balance, total);
        return;
      }
      await payOrder(order.id);
      uni.showToast({ title: '支付成功', icon: 'success' });
    } else if (order.status === '待收货') {
      await receiveOrder(order.id);
      uni.showToast({ title: '已确认收货，可发布香评', icon: 'success' });
      await loadProfileBundle();
    } else if (order.status === '已完成' && order.can_review) {
      const q = [
        `order_id=${encodeURIComponent(order.id)}`,
        order.product.id ? `product_id=${order.product.id}` : '',
        `name=${encodeURIComponent(order.product.name)}`,
        `spec=${encodeURIComponent(order.product.ml || '')}`
      ].filter(Boolean).join('&');
      uni.navigateTo({ url: `/pages/review/review?${q}` });
    } else if (order.status === '已完成') {
      if (order.product.id) {
        uni.navigateTo({ url: `/pages/product/product?id=${order.product.id}` });
      } else {
        uni.navigateTo({ url: '/pages/discover/discover' });
      }
    } else if (order.status === '待发货') {
      uni.showToast({ title: '已提醒商家发货', icon: 'none' });
    }
  } catch (e) {
    console.error(e);
  }
};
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
.tabs-container { margin-top: 24px; padding: 0 24px; }
.tabs-scroll { width: 100%; white-space: nowrap; }
.tabs-wrapper {
  display: inline-flex;
  flex-direction: row;
  flex-wrap: nowrap;
  gap: 8px;
  padding-bottom: 4px;
}
.tab-btn {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: 12px;
  letter-spacing: 0.02em;
  color: #9b807c;
  border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.65);
  background-color: rgba(255,255,255,0.32);
  padding: 8px 16px;
  backdrop-filter: blur(20px);
}
.tab-btn.active {
  color: #59413e;
  font-weight: 500;
  border-color: rgba(216,183,141,0.45);
  background-color: rgba(241,216,220,0.7);
  box-shadow: 0 10px 22px rgba(164,111,111,0.12);
}
.orders-list-section { margin-top: 24px; padding: 0 24px; }
.orders-stack { display: flex; flex-direction: column; gap: 16px; }
.order-card {
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 16px;
  box-shadow: 0 20px 50px rgba(118,81,76,0.1); backdrop-filter: blur(30px);
}
.order-header {
  display: flex; justify-content: space-between; align-items: center;
  border-bottom: 1px solid rgba(216,183,141,0.2); padding-bottom: 12px; margin-bottom: 16px;
}
.order-meta { display: flex; flex-direction: column; }
.order-id { font-size: 10px; letter-spacing: 0.2em; color: #b0928e; }
.order-time { margin-top: 4px; font-size: 12px; letter-spacing: 0.08em; color: #967a74; }
.order-status-badge { border-radius: 9999px; background-color: rgba(241,216,220,0.7); padding: 4px 12px; }
.order-status-badge text { font-size: 11px; letter-spacing: 0.12em; color: #7f5c57; font-weight: 500; }
.order-body { display: flex; gap: 16px; }
.bottle-display { width: 80px; display: flex; justify-content: center; }
.item-meta { flex: 1; display: flex; flex-direction: column; }
.item-meta .brand { font-size: 10px; letter-spacing: 0.22em; color: #b6998f; }
.item-meta .name { margin-top: 4px; font-size: 16px; font-weight: 500; letter-spacing: 0.08em; color: #4f3c39; }
.item-meta .note { margin-top: 4px; font-size: 11px; line-height: 1.4; letter-spacing: 0.06em; color: #967a74; }
.item-meta .spec { margin-top: 8px; font-size: 11px; letter-spacing: 0.08em; color: #967a74; }
.order-billing-detail {
  margin-top: 16px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.6);
  background-color: rgba(255,255,255,0.28); padding: 12px;
}
.billing-row { display: flex; justify-content: space-between; align-items: center; }
.billing-row .lbl { font-size: 12px; letter-spacing: 0.08em; color: #7d625d; }
.billing-row .val { font-family: serif; font-size: 17px; color: #6f514c; }
.shipping-address { display: block; margin-top: 8px; font-size: 11px; line-height: 1.5; letter-spacing: 0.06em; color: #967a74; }
.order-actions { margin-top: 16px; display: flex; justify-content: flex-end; flex-wrap: wrap; align-items: center; gap: 8px; }
.btn-secondary,
.btn-primary {
  height: 36px;
  padding: 0 16px;
  border-radius: 9999px;
  font-size: 12px;
  letter-spacing: 0.04em;
}
.btn-secondary {
  border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.34);
  color: #80625d;
}
.btn-primary {
  background-color: #7f5c57;
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(105,69,65,0.16);
}
.reviewed-tag,
.aftersale-tag {
  align-self: center;
  border-radius: 9999px;
  background-color: rgba(241,216,220,0.55);
  padding: 6px 12px;
  margin-right: auto;
}
.reviewed-tag text,
.aftersale-tag text { font-size: 11px; color: #967a74; letter-spacing: 0.08em; }
.empty-state {
  border-radius: 24px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.36); padding: 32px; text-align: center; backdrop-filter: blur(20px);
}
.empty-state text { font-size: 13px; letter-spacing: 0.08em; color: #967a74; }

.form-overlay {
  position: fixed; left: 0; right: 0; top: 0; bottom: 0;
  z-index: 1000; display: flex; align-items: flex-end;
}
.form-mask { position: absolute; inset: 0; background: rgba(71,53,50,0.3); }
.form-card {
  position: relative; z-index: 1; width: 100%; margin: 0 16px 24px;
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.85);
  background-color: #fff; padding: 24px;
  box-shadow: 0 24px 48px rgba(93,60,57,0.15);
  box-sizing: border-box;
}
.form-title { display: block; font-family: serif; font-size: 20px; color: #473532; }
.form-subtitle { display: block; margin-top: 6px; margin-bottom: 16px; font-size: 12px; color: #967a74; }
.reason-input {
  width: 100%; min-height: 100px; border-radius: 14px;
  border: 1px solid rgba(216,183,141,0.35); background-color: rgba(255,255,255,0.9);
  padding: 12px 14px; font-size: 14px; color: #5f4945; box-sizing: border-box;
}
.form-actions { margin-top: 16px; display: flex; gap: 10px; }
.form-btn { flex: 1; height: 40px; }
</style>
