import { storage, writeAtomic } from '@src/infrastructure/storage/files';
import sizeOf from 'image-size';
import { extname } from 'node:path';
import sharp from 'sharp';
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

export function compressImageFromBuffer(buffer: Buffer, targetSize = 0): Promise<Buffer> {
  const theme = Cfg.getConfig('theme');
  if (!targetSize) targetSize = theme?.compress || 0;
  if (targetSize === 0) {
    return Promise.resolve(buffer);
  }

  // 使用 image-size 获取图片尺寸
  const dimensions = sizeOf(buffer);
  const originalSize = buffer.length;

  // 计算压缩比例
  const scaleFactor = Math.sqrt((targetSize * 1024) / originalSize);

  const size =
    dimensions.width && dimensions.height
      ? [Math.round(dimensions.width * scaleFactor), Math.round(dimensions.height * scaleFactor)]
      : [null, null];

  return new Promise((resolve, reject) => {
    // 使用 sharp 进行图片压缩
    if (theme.quality == 100) {
      sharp(buffer)
        .resize(...size)
        .toBuffer()
        .then((data) => {
          resolve(data);
        })
        .catch((err) => {
          if (err) {
            reject(err);
          }
        });
    } else {
      sharp(buffer)
        .resize(...size)
        .jpeg({ quality: theme.quality })
        .toBuffer()
        .then((data) => {
          resolve(data);
        })
        .catch((err) => {
          if (err) {
            reject(err);
          }
        });
    }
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
    stream.on('error', (err) => {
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
  await writeAtomic(
    'img/water.png',
    await sharp(await bufferOf(basePicture))
      .resize({ width: 100, height: 100, fit: 'cover', position: sharp.strategy.entropy })
      .toBuffer()
  );
}
export async function dealWithBuffer(basePicture) {
  await writeAtomic(
    'img/3.webp',
    await sharp(await bufferOf(basePicture))
      .resize(800)
      .webp()
      .toBuffer()
  );
}
export async function addText(basePicture, font, newFilePath) {
  const { fontSize, text, color, left, top } = font;
  const input = Buffer.from(
    textToSvg.loadSync().getSVG(text, { fontSize, anchor: 'left top', attributes: { fill: color } })
  );
  await writeAtomic(
    newFilePath,
    await sharp(await bufferOf(basePicture))
      .composite([{ input, top, left }])
      .withMetadata()
      .toBuffer()
  );
}
export async function addWatermark(basePicture, watermarkPicture, newFilePath) {
  const input = await bufferOf(watermarkPicture);
  await writeAtomic(
    newFilePath,
    await sharp(await bufferOf(basePicture))
      .composite([{ input, blend: 'overlay', left: 50, top: 50 }])
      .withMetadata()
      .webp({ quality: 90 })
      .toBuffer()
  );
}
