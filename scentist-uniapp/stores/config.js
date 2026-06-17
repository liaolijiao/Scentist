import { reactive } from 'vue';
import { request } from '../utils/request.js';

export const configStore = reactive({
  loaded: false,
  brandName: '小张精选',
  storeName: '小张官方精品数码店',
  guaranteeTags: [],
  rechargePresets: [50, 100, 200, 500],
  chatWelcome: '',
  chatQuickQuestions: [],
  chatDefaultReply: ''
});

export async function loadAppConfig() {
  const data = await request({ url: '/config', auth: false });
  configStore.brandName = data.brandName || 'Scentist';
  configStore.storeName = data.storeName || '香学家 · 奈奈臻选沙龙';
  configStore.guaranteeTags = data.guaranteeTags || [];
  configStore.rechargePresets = data.rechargePresets || [50, 100, 200, 500];
  configStore.chatWelcome = data.chatWelcome || '';
  configStore.chatQuickQuestions = data.chatQuickQuestions || [];
  configStore.chatDefaultReply = data.chatDefaultReply || data.chatFallback || '';
  configStore.loaded = true;
  return data;
}

export async function fetchChatReply(question) {
  const data = await request({
    url: '/chat/reply',
    method: 'POST',
    auth: false,
    data: { question }
  });
  return data.answer;
}

export function mapProductRow(prod) {
  if (!prod) return null;
  return {
    id: prod.id,
    name: prod.name,
    desc: prod.desc,
    spec: prod.spec,
    price: Number(prod.price).toFixed(prod.price % 1 === 0 ? 0 : 2),
    oldPrice: prod.old_price ? Number(prod.old_price).toFixed(0) : '',
    badge: prod.badge,
    bg: prod.bg || '#f1f5f9',
    icon: prod.icon,
    iconColor: prod.icon_color || '#f59f00',
    image: prod.image,
    category_id: prod.category_id,
    is_flash: prod.is_flash,
    weight: prod.weight,
    material: prod.material,
    seller: prod.seller,
    detail_content: prod.detail_content,
    reviews: prod.reviews || [],
    reviewCount: prod.reviewCount || 0,
    goodRate: prod.goodRate ?? 100
  };
}
