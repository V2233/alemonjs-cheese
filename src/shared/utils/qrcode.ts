import { writeAtomic } from '@src/infrastructure/storage/files';
import QRCode from 'qrcode';

export async function getQRCode(
  data: string,
  outputPath = '',
  options?: QRCode.QRCodeToDataURLOptions
): Promise<string> {
  const url = await QRCode.toDataURL(data, { type: 'image/png', ...options });
  if (outputPath) await writeAtomic(outputPath, Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  return url;
}
