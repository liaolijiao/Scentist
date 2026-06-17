/**
 * 子页面返回：有历史则 back，否则 reLaunch 到兜底页
 */
export function safeNavigateBack(fallback = '/pages/profile/profile') {
  const pages = getCurrentPages();
  if (pages.length > 1) {
    uni.navigateBack({
      fail: () => goFallback(fallback)
    });
    return;
  }
  goFallback(fallback);
}

function goFallback(fallback) {
  uni.redirectTo({
    url: fallback,
    fail: () => {
      uni.reLaunch({ url: fallback });
    }
  });
}
