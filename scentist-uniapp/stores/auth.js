import { reactive } from 'vue';
import { request } from '../utils/request.js';

const TOKEN_KEY = 'user_token';
const USER_KEY = 'user_info';

export const authStore = reactive({
  token: '',
  user: null
});

export function isLoggedIn() {
  return !!authStore.token;
}

export function getToken() {
  return authStore.token;
}

export function initAuthFromStorage() {
  authStore.token = uni.getStorageSync(TOKEN_KEY) || '';
  const raw = uni.getStorageSync(USER_KEY);
  authStore.user = raw ? JSON.parse(raw) : null;
}

function persistSession(token, user) {
  authStore.token = token;
  authStore.user = user;
  uni.setStorageSync(TOKEN_KEY, token);
  uni.setStorageSync(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  authStore.token = '';
  authStore.user = null;
  uni.removeStorageSync(TOKEN_KEY);
  uni.removeStorageSync(USER_KEY);
}

export async function login(username, password) {
  const data = await request({
    url: '/auth/login',
    method: 'POST',
    data: { username, password },
    auth: false
  });
  persistSession(data.token, data.user);
  return data.user;
}

export async function register(username, password, nickname) {
  const data = await request({
    url: '/auth/register',
    method: 'POST',
    data: { username, password, nickname },
    auth: false
  });
  persistSession(data.token, data.user);
  return data.user;
}

export function logout() {
  clearSession();
  uni.reLaunch({ url: '/pages/login/login' });
}

export function requireLogin() {
  if (!isLoggedIn()) {
    uni.reLaunch({ url: '/pages/login/login' });
    return false;
  }
  return true;
}
