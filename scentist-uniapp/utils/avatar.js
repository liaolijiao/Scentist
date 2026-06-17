function compressViaCanvas(filePath, maxSize = 512, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('图片压缩失败'));
            return;
          }
          resolve(URL.createObjectURL(blob));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => reject(new Error('图片加载失败'));
    img.src = filePath;
  });
}

export function prepareAvatarFile(filePath) {
  if (!filePath || filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return Promise.resolve(filePath);
  }

  if (typeof uni.compressImage === 'function') {
    return new Promise((resolve) => {
      uni.compressImage({
        src: filePath,
        quality: 70,
        success: (res) => resolve(res.tempFilePath || filePath),
        fail: () => resolve(filePath)
      });
    });
  }

  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    return compressViaCanvas(filePath).catch(() => filePath);
  }

  return Promise.resolve(filePath);
}
