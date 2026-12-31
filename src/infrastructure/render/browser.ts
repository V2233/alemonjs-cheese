import { Picture, type RenderOptions } from 'jsxp';
import type { ReactElement } from 'react';

let picture: Picture | undefined;
export async function renderCard(component: ReactElement, options?: RenderOptions) {
  picture ??= new Picture();
  const image = await picture.screenshot({ component }, options);
  if (!image?.length) throw new Error('卡片渲染失败');
  return image;
}
export async function closeRenderer() {
  const current = picture;
  picture = undefined;
  await current?.dispose();
}
