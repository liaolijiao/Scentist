import { reactive } from 'vue';

export const checkoutSession = reactive({
  mode: 'cart',
  items: [],
  returnUrl: '/pages/cart/cart'
});

export function setCartCheckout() {
  checkoutSession.mode = 'cart';
  checkoutSession.items = [];
  checkoutSession.returnUrl = '/pages/cart/cart';
}

export function setBuyNowCheckout(item, productId) {
  checkoutSession.mode = 'buyNow';
  checkoutSession.items = [item];
  checkoutSession.returnUrl = `/pages/product/product?id=${productId}`;
}

export function clearCheckoutSession() {
  checkoutSession.mode = 'cart';
  checkoutSession.items = [];
  checkoutSession.returnUrl = '/pages/cart/cart';
}
