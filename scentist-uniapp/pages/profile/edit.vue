<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">香学家</text>
          <text class="title">编辑资料</text>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="form-card">
        <view class="avatar-row">
          <view class="avatar-picker scent-btn" @click="chooseAvatar">
            <view class="avatar-box">
              <image v-if="avatarPreview" :src="avatarPreview" class="avatar-img" mode="aspectFill" />
              <svg v-else xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#6f514c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </view>
            <text class="avatar-hint">点击更换头像</text>
          </view>
        </view>

        <view class="input-group">
          <text class="field-label">昵称</text>
          <input v-model="nickname" type="text" class="field-input" placeholder="请输入昵称" />
        </view>
        <view class="input-group">
          <text class="field-label">手机号</text>
          <input v-model="phone" type="text" class="field-input" placeholder="请输入手机号" />
        </view>

        <view class="save-btn scent-btn" @click="saveProfile">保存资料</view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { authStore, requireLogin } from '../../stores/auth.js';
import { updateProfile, loadProfileBundle, uploadAvatar } from '../../stores/profile.js';
import { prepareAvatarFile } from '../../utils/avatar.js';

const nickname = ref('');
const phone = ref('');
const avatarPreview = ref('');
const pendingAvatarPath = ref('');
const saving = ref(false);

onShow(async () => {
  if (!requireLogin()) return;
  await loadProfileBundle();
  nickname.value = authStore.user?.nickname || authStore.user?.display_name || '';
  phone.value = authStore.user?.phone || '';
  avatarPreview.value = authStore.user?.avatar || '';
  pendingAvatarPath.value = '';
});

const chooseAvatar = () => {
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['album', 'camera'],
    success: (res) => {
      const path = res.tempFilePaths?.[0];
      if (!path) return;
      avatarPreview.value = path;
      pendingAvatarPath.value = path;
    }
  });
};

const goBack = () => leaveEditPage();

function leaveEditPage() {
  uni.redirectTo({
    url: '/pages/profile/profile',
    fail: () => uni.reLaunch({ url: '/pages/profile/profile' })
  });
}

const saveProfile = async () => {
  if (saving.value) return;
  saving.value = true;
  try {
    if (pendingAvatarPath.value) {
      const compressed = await prepareAvatarFile(pendingAvatarPath.value);
      await uploadAvatar(compressed);
      if (compressed.startsWith('blob:')) URL.revokeObjectURL(compressed);
      pendingAvatarPath.value = '';
      avatarPreview.value = authStore.user?.avatar || '';
    }
    await updateProfile({ nickname: nickname.value, phone: phone.value });
    uni.showToast({ title: '资料保存成功', icon: 'success' });
    setTimeout(() => leaveEditPage(), 600);
  } catch (e) {
    console.error(e);
  } finally {
    saving.value = false;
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
.form-section { margin-top: 32px; padding: 0 24px; }
.form-card {
  border-radius: 32px; border: 1px solid rgba(255,255,255,0.7);
  background-color: rgba(255,255,255,0.38); padding: 24px;
  box-shadow: 0 24px 64px rgba(118,81,76,0.11); backdrop-filter: blur(30px);
}
.avatar-row { display: flex; justify-content: center; margin-bottom: 24px; }
.avatar-picker { display: flex; flex-direction: column; align-items: center; gap: 10px; }
.avatar-box {
  width: 80px; height: 80px; border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(241,216,220,0.65);
  display: flex; align-items: center; justify-content: center;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.06); overflow: hidden;
}
.avatar-img { width: 100%; height: 100%; }
.avatar-hint { font-size: 11px; letter-spacing: 0.12em; color: #b0928e; }
.input-group { margin-bottom: 20px; display: flex; flex-direction: column; }
.field-label { font-size: 11px; letter-spacing: 0.2em; color: #b0928e; }
.field-input {
  margin-top: 8px; width: 100%; border-radius: 18px;
  border: 1px solid rgba(255,255,255,0.7); background-color: rgba(255,255,255,0.36);
  padding: 12px 16px; font-size: 14px; letter-spacing: 0.08em; color: #5f4945;
  outline: none; backdrop-filter: blur(20px); box-sizing: border-box;
}
.save-btn {
  width: 100%; height: 44px; margin-top: 24px;
  border-radius: 9999px; background-color: #7f5c57;
  font-size: 14px; letter-spacing: 0.1em; color: #ffffff;
  box-shadow: 0 12px 28px rgba(105,69,65,0.2);
}
</style>
