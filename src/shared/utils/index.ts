import fetch from 'node-fetch';
import { createHash } from 'node:crypto';
import { storage } from '@src/infrastructure/storage/files';
import { URL } from 'url';

/**
 * 格式化时间
 * @param timeStamp 时间戳
 * @param format 'YYYY/MM/DD hh:mm:ss'
 * @returns 'YYYY/MM/DD hh:mm:ss'
 */
export function getTime(timeStamp = new Date(), format = 'YYYY/MM/DD hh:mm:ss') {
  const padZero = (num: number) => num.toString().padStart(2, '0');

  const options = {
    // 'YY': () => timeStamp.getFullYear().toString().slice(-2),  // 两位年份
    YYYY: () => timeStamp.getFullYear().toString(), // 四位年份
    MM: () => padZero(timeStamp.getMonth() + 1), // 两位月份
    DD: () => padZero(timeStamp.getDate()), // 两位日期
    hh: () => padZero(timeStamp.getHours() % 12 || 12), // 12小时制小时（带前导零）
    HH: () => padZero(timeStamp.getHours()), // 24小时制小时（带前导零）
    mm: () => padZero(timeStamp.getMinutes()), // 两位分钟
    ss: () => padZero(timeStamp.getSeconds()), // 两位秒
    a: () => (timeStamp.getHours() < 12 ? 'am' : 'pm'), // 上下午标识
    A: () => (timeStamp.getHours() < 12 ? 'AM' : 'PM'), // 上下午标识（大写）
  };

  let formattedDate = format;

  for (const key in options) {
    if (format.includes(key)) {
      formattedDate = formattedDate.replace(new RegExp(key, 'g'), options[key]());
    }
  }

  return formattedDate;
}

/**
 * 获取文件buffer
 * @param url
 * @returns
 */
export async function requestBuffer(url: string): Promise<Buffer> {
  if (!/^https?:/i.test(url)) return storage().store.readFile(url);
  const response = await fetch(new URL(url));
  if (!response.ok) throw Error('HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

/**
 * 休眠
 * @param ms
 * @returns
 */
export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 十六进制转RGB
 * @param hex
 * @param opacity
 * @returns
 */
export function hexToRgb(hex: string, opacity = 0.5) {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((x) => x + x)
      .join('');
  }
  const color = hex.match(/.{2}/g)?.map((x) => parseInt(x, 16)) || [];
  // 返回rgb
  if (color.length == 3) {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${opacity})`;
  }
  if (color.length == 4) {
    return `rgba(${color[1]}, ${color[2]}, ${color[2]}, ${(color[0] / 255).toFixed(2)})`;
  }
  return '#' + hex;
}

/**
 * 获取md5
 * @param buffer
 * @returns
 */
export async function createMD5(buffer: Buffer) {
  const hash = createHash('md5');
  hash.update(buffer);
  return hash.digest('hex');
}
