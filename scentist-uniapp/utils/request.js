import { getToken, clearSession } from '../stores/auth.js';

const BASE_URL = 'http://localhost:100/v1';

export { BASE_URL as API_BASE };
const DISABLED_REASON_KEY = 'login_disabled_reason';

function appendQueryParams(url, data) {
  if (!data || typeof data !== 'object') return url;
  const parts = [];
  for (const [key, value] of Object.entries(data)) {
    if (value === undefined || value === null || value === '') continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  if (!parts.length) return url;
  const joiner = url.includes('?') ? '&' : '?';
  return `${url}${joiner}${parts.join('&')}`;
}

function resolveRequestUrl(url, method, data) {
  const base = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  if (method.toUpperCase() === 'GET') {
    return appendQueryParams(base, data);
  }
  return base;
}

function buildRequestError(body, statusCode) {
  const err = new Error(body?.message || `服务器错误 (${statusCode})`);
  err.code = body?.code;
  err.disabledReason = body?.disabled_reason;
  return err;
}

function handleUserDisabled(body, auth) {
  const reason = (body?.disabled_reason || '').trim() || '请联系管理员';
  if (auth) {
    clearSession();
    uni.setStorageSync(DISABLED_REASON_KEY, reason);
    uni.reLaunch({ url: '/pages/login/login' });
    return;
  }
}

/**
 * @param {Object} options
 * @param {boolean} [options.auth=true] 是否附带用户 Token
 */
export function request(options = {}) {
  const { url, method = 'GET', data = {}, headers = {}, auth = true } = options;
  const httpMethod = method.toUpperCase();
  const requestUrl = resolveRequestUrl(url, httpMethod, data);
  const requestData = httpMethod === 'GET' ? undefined : data;

  const header = {
    'Content-Type': 'application/json',
    ...headers
  };
  if (auth) {
    const token = getToken();
    if (token) {
      header.Authorization = `Bearer ${token}`;
    }
  }

  return new Promise((resolve, reject) => {
    uni.request({
      url: requestUrl,
      method: httpMethod,
      data: requestData,
      header,
      success: (res) => {
        const { statusCode, data: body } = res;

        if (statusCode === 401) {
          if (auth) {
            clearSession();
            uni.showToast({ title: '请重新登录', icon: 'none' });
            setTimeout(() => {
              uni.reLaunch({ url: '/pages/login/login' });
            }, 500);
          } else {
            uni.showToast({
              title: body?.message || '用户名或密码错误',
              icon: 'none',
              duration: 2500
            });
          }
          reject(buildRequestError(body, statusCode));
          return;
        }

        if (statusCode >= 200 && statusCode < 300) {
          if (body && body.success) {
            resolve(body.data);
          } else {
            uni.showToast({
              title: body?.message || '请求失败',
              icon: 'none'
            });
            reject(new Error(body?.message || '请求失败'));
          }
          return;
        }

        if (body?.code === 'USER_DISABLED') {
          if (auth) {
            handleUserDisabled(body, auth);
          } else {
            uni.showToast({
              title: body?.message || '账号不可用',
              icon: 'none',
              duration: 2500
            });
          }
          reject(buildRequestError(body, statusCode));
          return;
        }

        if (statusCode === 403) {
          uni.showToast({
            title: body?.message || (auth ? '无权限访问' : '登录失败'),
            icon: 'none',
            duration: 2500
          });
          reject(buildRequestError(body, statusCode));
          return;
        }

        uni.showToast({
          title: body?.message || `服务器错误 (${statusCode})`,
          icon: 'none'
        });
        reject(buildRequestError(body, statusCode));
      },
      fail: (err) => {
        console.error('Network request failed:', err);
        uni.showToast({
          title: '网络连接超时，请检查后端服务是否开启',
          icon: 'none',
          duration: 3000
        });
        reject(err);
      }
    });
  });
}

export default request;
