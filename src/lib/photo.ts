// Turns a photo from the phone (camera or gallery) into a small 4:5 JPEG
// so it fits inside a GitHub issue (max ~48 KB of text).
import { MAX_PHOTO } from './model.ts';

async function load(file: File): Promise<CanvasImageSource & { width: number; height: number }> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    URL.revokeObjectURL(url);
    return img;
  }
}

export async function fileToPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not an image.');
  const img = await load(file);
  const ratio = 4 / 5;
  let sw = img.width;
  let sh = img.height;
  if (sw / sh > ratio) sw = sh * ratio;
  else sh = sw / ratio;
  const sx = (img.width - sw) / 2;
  const sy = Math.max(0, (img.height - sh) / 2 - sh * 0.08); // keep faces in frame (slightly higher crop)

  for (const w of [320, 260, 200, 160]) {
    const h = Math.round(w / ratio);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    for (const q of [0.82, 0.72, 0.6, 0.5]) {
      const url = canvas.toDataURL('image/jpeg', q);
      if (url.length <= MAX_PHOTO) return url;
    }
  }
  throw new Error('Could not make this photo small enough. Try another one.');
}
