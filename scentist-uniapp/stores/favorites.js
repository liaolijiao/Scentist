import { reactive } from 'vue';
import { request } from '../utils/request.js';

export const favoriteStore = reactive({
  productIds: []
});

export async function fetchFavorites() {
  const data = await request({ url: '/favorites' });
  favoriteStore.productIds = (data || []).map((id) => Number(id));
  return favoriteStore.productIds;
}

export function isFavorite(productId) {
  const id = Number(productId);
  return favoriteStore.productIds.some((pid) => Number(pid) === id);
}

export async function toggleFavorite(productId) {
  uni.vibrateShort({});
  const data = await request({
    url: '/favorites/toggle',
    method: 'POST',
    data: { product_id: Number(productId) }
  });
  favoriteStore.productIds = (data || []).map((id) => Number(id));
  const added = isFavorite(productId);
  uni.showToast({
    title: added ? '宝贝收藏成功' : '已取消收藏',
    icon: added ? 'success' : 'none'
  });
}
