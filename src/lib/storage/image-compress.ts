export async function compressProductImage(
  file: File,
  maxDimension = 640,
  quality = 0.78
): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error('Image compression requires browser environment');
  }

  const imageSource = await loadImageElement(file);
  const { width: srcW, height: srcH } = imageSource;

  let targetW = srcW;
  let targetH = srcH;

  if (srcW > maxDimension || srcH > maxDimension) {
    if (srcW >= srcH) {
      targetW = maxDimension;
      targetH = Math.max(1, Math.round((srcH / srcW) * maxDimension));
    } else {
      targetH = maxDimension;
      targetW = Math.max(1, Math.round((srcW / srcH) * maxDimension));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể xử lý ảnh trên trình duyệt này');
  }

  // Fill warm white background so transparent PNGs compress cleanly to JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(imageSource.el, 0, 0, targetW, targetH);

  // Try WebP first, fall back to JPEG (iOS Safari 14+ supports both; JPEG is universally tiny)
  const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
  return jpegDataUrl;
}

function loadImageElement(
  file: File
): Promise<{ el: HTMLImageElement; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width || 600;
      const height = img.naturalHeight || img.height || 600;
      URL.revokeObjectURL(objectUrl);
      resolve({ el: img, width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không đọc được tệp hình ảnh này'));
    };
    img.src = objectUrl;
  });
}
