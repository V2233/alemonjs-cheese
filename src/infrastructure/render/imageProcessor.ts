import { storage, writeAtomic } from '@src/infrastructure/storage/files';
import { extname } from 'node:path';
import Vips from 'wasm-vips';
import { Stream } from 'node:stream';
import textToSvg from 'text-to-svg';
import Cfg from '@src/app/config';

export async function processFolder(inputFolder: string, outputFolder: string) {
  const { store } = storage();
  for (const file of await store.readdir(inputFolder)) {
    const input = inputFolder + '/' + file;
    const output = outputFolder + '/' + file;
    if ((await store.stat(input)).isDirectory()) await processFolder(input, output);
    else if (isImageFile(input)) await compressImage(input, output);
  }
}
export function isImageFile(path: string) {
  return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'].includes(extname(path).toLowerCase());
}
export async function compressImage(input: string, output: string, targetSize = 0) {
  const bytes = await storage().store.readFile(input);
  const result = await compressImageFromBuffer(bytes, targetSize);
  await writeAtomic(output, result);
  return result;
}

let runtime: ReturnType<typeof Vips> | undefined;

async function transform(bytes: Buffer, apply: (image: Vips.Image, track: (image: Vips.Image) => Vips.Image, ext: string, vips: typeof Vips) => Uint8Array) {
  runtime ??= Vips({ dynamicLibraries: ['vips-resvg.wasm'] }).then(vips => {
    vips.concurrency(2);
    return vips;
  });
  const vips = await runtime;
  const images: Vips.Image[] = [];
  const track = (image: Vips.Image) => {
    images.push(image);
    return image;
  };
  try {
    const image = track(vips.Image.newFromBuffer(bytes));
    const format = image.getString('vips-loader').split('load')[0];
    const ext = ['jpeg', 'webp', 'gif'].includes(format) ? '.' + format : '.png';
    return Buffer.from(apply(image, track, ext, vips));
  } finally {
    for (const image of images.reverse()) image.delete();
  }
}

export async function compressImageFromBuffer(buffer: Buffer, targetSize = 0): Promise<Buffer> {
  const theme = Cfg.getConfig('theme');
  targetSize ||= theme?.compress || 0;
  if (!targetSize) return buffer;
  const scale = Math.sqrt((targetSize * 1024) / buffer.length);
  return transform(buffer, (image, track, ext) => {
    const output = track(image.resize(scale));
    return theme.quality == 100 ? output.writeToBuffer(ext, { keep: 'none' }) : output.writeToBuffer('.jpg', { keep: 'none', Q: Number(theme.quality) });
  });
}

//转化Buffer流对象，并将buffer流合并成一个，并期约返回
export function streamToBuffer(stream: Stream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const bufferList: Buffer[] = [];
    //图片流数据
    stream.on('data', (data: any) => {
      bufferList.push(data);
    });
    stream.on('error', err => {
      reject(err);
    });
    //end为追加数据
    stream.on('end', () => {
      //这里是合并buffer对象
      resolve(Buffer.concat(bufferList));
    });
  });
}

async function bufferOf(value: Buffer | string) {
  return typeof value === 'string' ? storage().store.readFile(value) : value;
}
export async function dealWithStream(basePicture) {
  const data = await transform(await bufferOf(basePicture), (image, track) =>
    track(image.thumbnailImage(100, { height: 100, crop: 'entropy' })).writeToBuffer('.png', { keep: 'none' })
  );
  await writeAtomic('img/water.png', data);
}
export async function dealWithBuffer(basePicture) {
  const data = await transform(await bufferOf(basePicture), (image, track) => track(image.resize(800 / image.width)).writeToBuffer('.webp', { keep: 'none' }));
  await writeAtomic('img/3.webp', data);
}
async function composite(base: Buffer, overlay: Buffer, left: number, top: number, watermark: boolean) {
  return transform(base, (image, track, ext, vips) => {
    const layer = track(vips.Image.newFromBuffer(overlay));
    const output = track(image.composite2(layer, watermark ? 'overlay' : 'over', { x: left, y: top }));
    return watermark ? output.writeToBuffer('.webp', { Q: 90 }) : output.writeToBuffer(ext);
  });
}
export async function addText(basePicture, font, newFilePath) {
  const { fontSize, text, color, left, top } = font;
  const input = Buffer.from(textToSvg.loadSync().getSVG(text, { fontSize, anchor: 'left top', attributes: { fill: color } }));
  await writeAtomic(newFilePath, await composite(await bufferOf(basePicture), input, left, top, false));
}
export async function addWatermark(basePicture, watermarkPicture, newFilePath) {
  await writeAtomic(newFilePath, await composite(await bufferOf(basePicture), await bufferOf(watermarkPicture), 50, 50, true));
}
