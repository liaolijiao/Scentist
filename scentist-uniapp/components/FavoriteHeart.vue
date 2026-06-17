<template>
  <view :class="['heart-icon-button', active ? 'active' : '']" @click.stop="emit('click')">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      :fill="active ? '#b98586' : 'none'"
      :stroke="active ? '#b98586' : '#9d7773'"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  </view>
</template>

<script setup>
import { computed } from 'vue';
import { isFavorite } from '../stores/favorites.js';

const props = defineProps({
  productId: { type: [Number, String], required: true }
});

const emit = defineEmits(['click']);

const active = computed(() => isFavorite(props.productId));
</script>

<style scoped>
.heart-icon-button {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.65);
  background-color: rgba(255, 255, 255, 0.36);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
}

.heart-icon-button.active {
  border-color: rgba(185, 133, 134, 0.55);
  background-color: rgba(241, 216, 220, 0.72);
}
</style>
