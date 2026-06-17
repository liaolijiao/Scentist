<template>
  <PhoneShell :show-nav="false">
    <view class="header-container">
      <view class="header-left">
        <view class="back-arrow-btn" @click="goBack">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#765d58" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </view>
        <view class="title-meta">
          <text class="eyebrow">一对一香气建议</text>
          <text class="title">专属顾问</text>
        </view>
      </view>
    </view>

    <view v-if="advisorTips.length" class="tips-section">
      <view v-for="tip in advisorTips" :key="tip" class="tip-pill">
        <text>{{ tip }}</text>
      </view>
    </view>

    <view class="chat-section">
      <scroll-view scroll-y class="chat-scroll" :scroll-into-view="scrollInto">
        <view v-for="msg in messages" :key="msg.id" :class="['bubble-row', msg.role]">
          <view :class="['bubble', msg.role]">
            <text>{{ msg.text }}</text>
          </view>
        </view>
        <view id="chat-bottom"></view>
      </scroll-view>

      <view v-if="quickQuestions.length" class="quick-row">
        <view
          v-for="q in quickQuestions"
          :key="q"
          class="quick-chip"
          @click="sendQuestion(q)"
        >
          <text>{{ q }}</text>
        </view>
      </view>

      <view class="input-row">
        <input
          v-model="draft"
          class="chat-input"
          type="text"
          confirm-type="send"
          placeholder="描述场景、肤质或偏好…"
          @confirm="sendQuestion(draft)"
        />
        <view :class="['send-btn', sending ? 'disabled' : '']" @click="sendQuestion(draft)">
          <text>发送</text>
        </view>
      </view>
    </view>
  </PhoneShell>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import PhoneShell from '../../components/PhoneShell.vue';
import { safeNavigateBack } from '../../utils/nav.js';
import { request } from '../../utils/request.js';
import { loadAppConfig, configStore, fetchChatReply } from '../../stores/config.js';

const draft = ref('');
const sending = ref(false);
const scrollInto = ref('');
const messages = ref([]);
const advisorPlan = ref(null);

const quickQuestions = computed(() => configStore.chatQuickQuestions || []);
const advisorTips = computed(() => {
  const tips = advisorPlan.value?.tips || [];
  const slot = advisorPlan.value?.booking_slot;
  return slot && !tips.includes(slot) ? [...tips, slot] : tips;
});

function pushMessage(role, text) {
  messages.value.push({ id: `${Date.now()}-${messages.value.length}`, role, text });
  nextTick(() => { scrollInto.value = 'chat-bottom'; });
}

async function bootstrapChat() {
  if (!configStore.loaded) {
    await loadAppConfig();
  }
  try {
    advisorPlan.value = await request({ url: '/advisor/plan', auth: false });
  } catch (e) {
    console.error(e);
  }
  if (!messages.value.length) {
    pushMessage('advisor', configStore.chatWelcome || '你好，我是你的专属香气顾问。可以告诉我场合、肤质或偏好。');
  }
}

onShow(bootstrapChat);

async function sendQuestion(raw) {
  const question = String(raw || '').trim();
  if (!question || sending.value) return;
  draft.value = '';
  pushMessage('member', question);
  sending.value = true;
  try {
    const answer = await fetchChatReply(question);
    pushMessage('advisor', answer || configStore.chatDefaultReply || '已记录你的偏好，稍后会有更具体的香气建议。');
  } catch (e) {
    pushMessage('advisor', configStore.chatDefaultReply || '顾问暂时离线，请稍后再试。');
  } finally {
    sending.value = false;
  }
}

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
.tips-section {
  margin-top: 20px;
  padding: 0 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tip-pill {
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.34);
  padding: 12px 16px;
}
.tip-pill text {
  font-size: 12px;
  line-height: 1.5;
  letter-spacing: 0.06em;
  color: #5f4945;
}
.chat-section {
  margin-top: 16px;
  padding: 0 24px 24px;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 280px);
  min-height: 360px;
}
.chat-scroll {
  flex: 1;
  overflow: hidden;
}
.bubble-row {
  display: flex;
  margin-bottom: 12px;
}
.bubble-row.member { justify-content: flex-end; }
.bubble-row.advisor { justify-content: flex-start; }
.bubble {
  max-width: 78%;
  border-radius: 18px;
  padding: 12px 14px;
}
.bubble.member {
  background-color: #7f5c57;
}
.bubble.member text { color: #fff; font-size: 13px; line-height: 1.55; }
.bubble.advisor {
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.42);
}
.bubble.advisor text { color: #4f3c39; font-size: 13px; line-height: 1.55; }
.quick-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.quick-chip {
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background-color: rgba(255, 255, 255, 0.34);
  padding: 8px 12px;
}
.quick-chip text {
  font-size: 11px;
  color: #765d58;
}
.input-row {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  align-items: center;
}
.chat-input {
  flex: 1;
  height: 44px;
  border-radius: 22px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  background-color: rgba(255, 255, 255, 0.44);
  padding: 0 16px;
  font-size: 13px;
  color: #473532;
}
.send-btn {
  border-radius: 9999px;
  background-color: #7f5c57;
  padding: 10px 16px;
}
.send-btn.disabled { opacity: 0.5; }
.send-btn text {
  font-size: 12px;
  letter-spacing: 0.1em;
  color: #fff;
}
</style>
