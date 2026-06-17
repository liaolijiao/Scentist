<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">香学家</text>
          <text class="title">地址管理</text>
        </view>
      </view>
    </view>

    <view class="address-section">
      <view class="add-address-btn scent-btn" @click="openForm">
        <text>+ 添加地址</text>
      </view>

      <view class="address-stack">
        <view v-for="(addr, index) in profileStore.addresses" :key="addr.id" class="address-card">
          <view class="card-layout">
            <view class="info-block">
              <view class="header-row">
                <text class="name">{{ addr.name }}</text>
                <text class="phone">{{ addr.phone }}</text>
                <view v-if="addr.isDefault" class="tag-badge"><text>默认</text></view>
              </view>
              <text class="address-detail">{{ addr.province }} {{ addr.city }} {{ addr.detail }}</text>
            </view>
            <view class="actions-col">
              <view class="edit-action" @click="setDefault(index)"><text>设为默认</text></view>
              <view class="edit-action danger" @click="removeAddr(index)"><text>删除</text></view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <view v-if="showForm" class="form-overlay">
      <view class="form-mask" @click="closeForm"></view>
      <view class="form-card" @click.stop>
        <text class="form-title">新增收货地址</text>
        <input v-model="form.name" type="text" placeholder="收件人" />
        <input v-model="form.phone" type="number" placeholder="手机号" />
        <input v-model="form.province" type="text" placeholder="省 / 直辖市" />
        <input v-model="form.city" type="text" placeholder="城市（可选）" />
        <input v-model="form.detail" type="text" placeholder="详细地址" />
        <view class="default-row">
          <switch :checked="form.isDefault" color="#7f5c57" @change="onDefaultChange" />
          <text>设为默认地址</text>
        </view>
        <view class="save-btn scent-btn" @click="saveAddress">保存</view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, reactive } from 'vue';
import { onShow, onBackPress } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { safeNavigateBack } from '../../utils/nav.js';
import { requireLogin } from '../../stores/auth.js';
import {
  profileStore,
  loadProfileBundle,
  addAddress,
  deleteAddressByIndex,
  setDefaultAddress
} from '../../stores/profile.js';

const showForm = ref(false);
const form = reactive({ name: '', phone: '', province: '', city: '', detail: '', isDefault: true });

onBackPress(() => {
  if (showForm.value) {
    closeForm();
    return true;
  }
  return false;
});

onShow(async () => {
  if (!requireLogin()) return;
  await loadProfileBundle();
});

const goBack = () => {
  if (showForm.value) {
    closeForm();
    return;
  }
  safeNavigateBack('/pages/profile/profile');
};
const openForm = () => { showForm.value = true; };
const closeForm = () => { showForm.value = false; };
const onDefaultChange = (e) => { form.isDefault = !!e.detail.value; };

const saveAddress = async () => {
  if (!form.name || !form.phone || !form.province || !form.detail) {
    uni.showToast({ title: '请填写完整地址', icon: 'none' });
    return;
  }
  await addAddress({ ...form });
  closeForm();
  form.name = '';
  form.phone = '';
  form.province = '';
  form.city = '';
  form.detail = '';
  form.isDefault = true;
  uni.showToast({ title: '地址已保存', icon: 'success' });
};

const setDefault = async (index) => {
  await setDefaultAddress(index);
  uni.showToast({ title: '已设为默认', icon: 'none' });
};

const removeAddr = (index) => {
  uni.showModal({
    title: '确认删除',
    content: '确定删除该地址吗？',
    success: async (res) => {
      if (res.confirm) {
        await deleteAddressByIndex(index);
        uni.showToast({ title: '已删除', icon: 'none' });
      }
    }
  });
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
  position: relative; z-index: 20;
}
.header-container { position: relative; z-index: 20; }
.title-meta { display: flex; flex-direction: column; }
.eyebrow { font-size: 11px; letter-spacing: 0.34em; color: #b0928e; }
.title { margin-top: 4px; font-family: serif; font-size: 26px; font-weight: 600; letter-spacing: 0.08em; color: #473532; }
.address-section { margin-top: 32px; padding: 0 24px 32px; }
.add-address-btn {
  width: 100%; height: 44px; border-radius: 9999px;
  background-color: #7f5c57; color: #ffffff;
  font-size: 14px; letter-spacing: 0.1em;
  box-shadow: 0 12px 28px rgba(105,69,65,0.2); margin-bottom: 24px;
}
.address-stack { display: flex; flex-direction: column; gap: 16px; }
.address-card {
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 20px;
  box-shadow: 0 20px 50px rgba(118,81,76,0.1); backdrop-filter: blur(30px);
}
.card-layout { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.info-block { flex: 1; }
.header-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.name { font-size: 16px; font-weight: 500; letter-spacing: 0.06em; color: #4f3c39; }
.phone { font-size: 13px; color: #8d706a; }
.tag-badge { border-radius: 9999px; background-color: rgba(241,216,220,0.7); padding: 2px 10px; }
.tag-badge text { font-size: 10px; color: #7f5c57; }
.address-detail { display: block; margin-top: 12px; font-size: 13px; line-height: 1.5; color: #80625d; }
.actions-col { display: flex; flex-direction: column; gap: 8px; }
.edit-action {
  border-radius: 9999px; border: 1px solid rgba(216,183,141,0.45);
  background-color: rgba(255,255,255,0.45); padding: 6px 12px;
  font-size: 11px; color: #7f5c57;
}
.edit-action.danger { color: #b98586; }

.form-overlay {
  position: fixed; left: 0; right: 0; top: 0; bottom: 0;
  z-index: 1000; display: flex; align-items: flex-end; pointer-events: auto;
}
.form-mask {
  position: absolute; inset: 0;
  background: rgba(71,53,50,0.3);
}
.form-card {
  position: relative; z-index: 1;
  width: 100%; margin: 0 16px 24px;
  border-radius: 28px; border: 1px solid rgba(255,255,255,0.85);
  background-color: #fff; padding: 24px;
  box-shadow: 0 24px 48px rgba(93,60,57,0.15);
}
.form-card input { margin-bottom: 12px; }
.form-title { display: block; margin-bottom: 16px; font-family: serif; font-size: 20px; color: #473532; }
.default-row {
  display: flex; align-items: center; gap: 10px;
  margin: 4px 0 16px; font-size: 13px; color: #80625d;
}
.save-btn {
  width: 100%; height: 44px; border-radius: 9999px;
  background-color: #7f5c57; color: #fff; font-size: 14px; letter-spacing: 0.1em;
}
</style>
