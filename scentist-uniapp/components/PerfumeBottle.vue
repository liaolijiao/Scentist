<template>
  <view :class="['perfume-bottle-container', small ? 'small' : '']" :style="customStyle">
    <view :class="['bottle-cap', toneClass]"></view>
    <view :class="['bottle-neck', toneClass]"></view>
    <view :class="['bottle-body', toneClass]">
      <view class="label-wrapper">
        <text class="brand-text">SCENTIST</text>
        <view class="brand-line"></view>
      </view>
      <view class="glass-reflection"></view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  tone: { type: String, default: 'rose' },
  small: { type: Boolean, default: false },
  customStyle: { type: Object, default: () => ({}) }
});

const toneClass = computed(() => `tone-${props.tone}`);
</script>

<style scoped>
.perfume-bottle-container {
  position: relative;
  width: 128px;
  height: 208px;
  display: flex;
  flex-direction: column;
  align-items: center;
  filter: drop-shadow(0 24px 28px rgba(112, 73, 69, 0.18));
}

.perfume-bottle-container.small {
  width: 80px;
  height: 112px;
  filter: drop-shadow(0 12px 14px rgba(112, 73, 69, 0.12));
}

.bottle-cap {
  position: absolute;
  left: 50%;
  top: 0;
  transform: translateX(-50%);
  width: 56px;
  height: 32px;
  border-top-left-radius: 18px;
  border-top-right-radius: 18px;
  border-bottom-left-radius: 6px;
  border-bottom-right-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: inset 0 1px 6px rgba(255, 255, 255, 0.75);
}

.small .bottle-cap {
  width: 36px;
  height: 20px;
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
  border-bottom-left-radius: 4px;
  border-bottom-right-radius: 4px;
}

.bottle-cap.tone-gold {
  background: linear-gradient(to bottom, #ead4a8, #bd9b66);
}

.bottle-cap.tone-rose {
  background: linear-gradient(to bottom, #ead3d1, #b98986);
}

.bottle-neck {
  position: absolute;
  left: 50%;
  top: 28px;
  transform: translateX(-50%);
  width: 36px;
  height: 32px;
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.small .bottle-neck {
  top: 16px;
  width: 24px;
  height: 20px;
}

.bottle-neck.tone-gold {
  background: linear-gradient(to bottom, #f3e3bf, #c0a06c);
}

.bottle-neck.tone-rose {
  background: linear-gradient(to bottom, #efd2d0, #c79a95);
}

.bottle-body {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 112px;
  height: 176px;
  border-radius: 34px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: inset 10px 8px 20px rgba(255, 255, 255, 0.72),
              inset -10px -18px 24px rgba(151, 105, 99, 0.12);
  backdrop-filter: blur(20px);
  display: flex;
  justify-content: center;
  align-items: center;
}

.small .bottle-body {
  width: 64px;
  height: 96px;
  border-radius: 22px;
  box-shadow: inset 5px 4px 10px rgba(255, 255, 255, 0.72),
              inset -5px -9px 12px rgba(151, 105, 99, 0.12);
}

.bottle-body.tone-gold {
  background: linear-gradient(to bottom right, rgba(255, 255, 255, 0.75), rgba(244, 233, 210, 0.6), rgba(212, 185, 135, 0.3));
}

.bottle-body.tone-rose {
  background: linear-gradient(to bottom right, rgba(255, 255, 255, 0.75), rgba(245, 221, 224, 0.55), rgba(217, 165, 170, 0.3));
}

.label-wrapper {
  position: absolute;
  top: 28%;
  left: 50%;
  transform: translateX(-50%);
  width: 80px;
  height: 64px;
  border-radius: 16px;
  border: 1px solid rgba(216, 183, 141, 0.35);
  background-color: rgba(255, 255, 255, 0.35);
  backdrop-filter: blur(8px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.small .label-wrapper {
  top: 28%;
  width: 44px;
  height: 40px;
  border-radius: 12px;
}

.brand-text {
  font-family: serif;
  font-size: 9px;
  letter-spacing: 0.28em;
  color: #6b514d;
  font-weight: bold;
}

.small .brand-text {
  font-size: 6px;
  letter-spacing: 0.2em;
}

.brand-line {
  margin-top: 4px;
  width: 32px;
  height: 1px;
  background-color: rgba(216, 183, 141, 0.7);
}

.small .brand-line {
  margin-top: 2px;
  width: 20px;
}

.glass-reflection {
  position: absolute;
  left: 16px;
  top: 20px;
  width: 20px;
  height: 80px;
  border-radius: 9999px;
  background-color: rgba(255, 255, 255, 0.45);
  filter: blur(2px);
}

.small .glass-reflection {
  left: 8px;
  top: 10px;
  width: 10px;
  height: 40px;
}
</style>
