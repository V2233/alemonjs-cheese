import React, { type ReactNode } from 'react';
import Cfg from '@src/app/config';
import { Template } from './common';
import { Mascot, type Scene } from './Mascot';
import { BannerArt } from './BannerArt';
import css from '@src/shared/styles/cards.css';

const themes: Record<Scene, [string, string, string, string, string]> = {
  menu: ['#ac580c', '#ffc444', '#fff2cf', '#ffdaa0', '奶酪小铺'],
  sky: ['#3565c4', '#91b9ff', '#e4f1ff', '#c9daff', '星愿手记'],
  quiz: ['#be4821', '#ffad87', '#fff0dd', '#ffd5b7', '梗图放映室'],
  rank: ['#9b5a0b', '#ffd370', '#fff2cf', '#ffdea0', '荣誉榜'],
  love: ['#be4168', '#ff97bb', '#ffebf0', '#ffd0e3', '心动手记'],
  mint: ['#08776b', '#5ae1c1', '#dbf8ef', '#b2efdf', '素材仓库'],
  tools: ['#366399', '#99c4ff', '#e5f1fe', '#cadffa', '奶酪工具箱'],
};
type PageProps = {
  scene: Scene;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  footer?: string;
  width?: string;
  logo?: string;
  banner?: boolean;
  styles?: string[];
  globalStyle?: ReactNode;
};
export function CardPage({
  scene,
  title,
  meta,
  children,
  footer,
  width,
  logo,
  banner,
  styles = [],
  globalStyle,
}: PageProps) {
  const cfg = Cfg.getConfig('theme');
  const dark = cfg.model === 'dark';
  const [ink, highlight, soft, fade, category] = themes[scene];
  const custom = cfg.model === 'custom';
  const variables = {
    '--accent': dark ? highlight : ink,
    '--tint': dark ? 'color-mix(in srgb, var(--accent) 14%, #182438)' : soft,
    '--fade': dark ? 'color-mix(in srgb, var(--accent) 22%, #121c30)' : fade,
    '--angle': cfg.mask_degree + 'deg',
    '--mask': '#' + cfg.mask_color,
    '--alpha': cfg.mask_opacity,
  } as React.CSSProperties;
  return (
    <Template
      styleSheet={[...styles, css]}
      globalStyle={globalStyle}
      bodyStyle={width ? { width } : undefined}
      hideBackground
    >
      <main className={'cc ' + scene + (dark ? ' night' : '') + (custom ? ' custom' : '')} style={variables}>
        {custom && cfg.bgurl && cfg.bgurl !== 'https://acg.yaohud.cn/dm/AI.php' && (
          <img className="cc-bg" src={cfg.bgurl} />
        )}
        {cfg.header_visible && banner && (
          <header className="cc-banner">
            <BannerArt name={scene === 'sky' ? '运势' : scene === 'love' ? '群友' : '识梗'} />
            <div style={{ position: 'relative' }}>
              <b>CHEESE · {category}</b>
              <h1>{title}</h1>
              {meta && <div>{meta}</div>}
            </div>
          </header>
        )}
        {cfg.header_visible && !banner && (
          <header className="cc-cover">
            <div className="cc-brand">
              <i />
              CHEESE <span> / </span>
              {category}
            </div>
            <h1>{title}</h1>
            {meta && <div className="cc-meta">{meta}</div>}
            {logo ? <img src={logo} className="cc-hero cc-logo" /> : <Mascot scene={scene} />}
          </header>
        )}
        {!cfg.header_visible && meta && <div className="cc-meta cc-compact">{meta}</div>}
        {children}
        <footer className="cc-footer">
          <span>{footer || '愿你今天也有好心情'}</span>
          <b>CHEESE ✦</b>
        </footer>
      </main>
    </Template>
  );
}
export function Section({
  title,
  extra,
  children,
}: {
  title: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="cc-section">
      <div className="cc-heading">
        <h2>{title}</h2>
        <small>{extra}</small>
      </div>
      {children}
    </section>
  );
}
export function Avatar({ src, name, size = 44 }: { src?: string; name: string; size?: number }) {
  return (
    <span className="cc-avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {src ? <img alt={Array.from(name)[0] || '酪'} src={src} /> : Array.from(name)[0] || '酪'}
    </span>
  );
}
export function Metrics({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="cc-metrics">
      {items.map(([label, val]) => (
        <div key={label}>
          <small>{label}</small>
          <b>{val}</b>
        </div>
      ))}
    </div>
  );
}
export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="cc-bar">
      <div style={{ width: Math.min(100, Math.max(0, (100 * value) / Math.max(1, max))) + '%' }} />
    </div>
  );
}
