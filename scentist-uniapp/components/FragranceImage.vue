<template>
  <view :class="['fragrance-image-wrap', sizeClass]">
    <image
      v-if="displaySrc"
      :src="displaySrc"
      mode="aspectFit"
      class="fragrance-image"
      @error="onError"
    />
    <PerfumeBottle v-else :tone="tone" :small="small" />
  </view>
</template>

<script setup>
import { ref, computed } from 'vue';
import PerfumeBottle from './PerfumeBottle.vue';

const props = defineProps({
  src: { type: String, default: '' },
  image: { type: String, default: '' },
  tone: { type: String, default: 'rose' },
  small: { type: Boolean, default: false },
  hero: { type: Boolean, default: false },
  mini: { type: Boolean, default: false }
});

const broken = ref(false);

const displaySrc = computed(() => {
  if (broken.value) return '';
  return props.src || props.image || '';
});

const sizeClass = computed(() => {
  if (props.hero) return 'hero';
  if (props.mini) return 'mini';
  if (props.small) return 'small';
  return 'regular';
});

function onError() {
  broken.value = true;
}
</script>

<style scoped>
.fragrance-image-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.fragrance-image-wrap.regular {
  width: 128px;
  height: 168px;
}

.fragrance-image-wrap.small {
  width: 80px;
  height: 112px;
}

.fragrance-image-wrap.hero {
  width: 140px;
  height: 190px;
}

.fragrance-image-wrap.mini {
  width: 64px;
  height: 64px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.5);
}

.fragrance-image {
  width: 100%;
  height: 100%;
  display: block;
}

.fragrance-image-wrap.mini .fragrance-image {
  border-radius: 16px;
}
</style>
