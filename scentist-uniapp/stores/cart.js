import { reactive } from 'vue';
import { request } from '../utils/request.js';

export const cartStore = reactive({
  items: []
});

function mapCartItems(list) {
  cartStore.items = (list || []).map((item) => ({
    ...item,
    checked: item.checked === 1 || item.checked === true
  }));
}

export function cartBadgeCount() {
  return cartStore.items.reduce((total, item) => total + item.quantity, 0);
}

export async function fetchCart() {
  const data = await request({ url: '/cart' });
  mapCartItems(data);
  return cartStore.items;
}

export async function addToCart(prod) {
  uni.vibrateShort({});
  const data = await request({
    url: '/cart/add',
    method: 'POST',
    data: {
      product_id: prod.id,
      spec: prod.spec || '',
      quantity: 1
    }
  });
  mapCartItems(data);
}

export async function toggleSelect(id) {
  const item = cartStore.items.find((x) => x.id === id);
  if (!item) return;
  const data = await request({
    url: '/cart/update',
    method: 'POST',
    data: { id, checked: !item.checked }
  });
  mapCartItems(data);
}

export async function toggleSelectAll(checked) {
  const data = await request({
    url: '/cart/update',
    method: 'POST',
    data: { id: 'all', checked }
  });
  mapCartItems(data);
}

export async function updateQty({ id, type }) {
  const item = cartStore.items.find((x) => x.id === id);
  if (!item) return;

  if (type === 'sub' && item.quantity <= 1) {
    return new Promise((resolve) => {
      uni.showModal({
        title: '确认删除',
        content: '确认将该商品从购物车中移除吗？',
        success: async (res) => {
          if (res.confirm) {
            const data = await request({
              url: '/cart/delete',
              method: 'POST',
              data: { id }
            });
            mapCartItems(data);
          }
          resolve();
        }
      });
    });
  }

  let newQty = item.quantity;
  if (type === 'add') newQty += 1;
  if (type === 'sub') newQty -= 1;

  const data = await request({
    url: '/cart/update',
    method: 'POST',
    data: { id, quantity: newQty }
  });
  mapCartItems(data);
}

export async function clearCart() {
  const data = await request({ url: '/cart/clear', method: 'POST' });
  mapCartItems(data);
}
