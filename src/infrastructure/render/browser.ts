import { Component, Playwright, type RenderOptions } from 'jsxp';
import type { ReactElement } from 'react';

let browser: Playwright | undefined;
export async function renderCard(component: ReactElement, options?: RenderOptions) {
  const html = await new Component().compile({ component }, 'local');
  browser ??= new Playwright();
  return browser.render(html, options);
}
export async function closeRenderer() {
  await browser?.close();
  browser = undefined;
}
