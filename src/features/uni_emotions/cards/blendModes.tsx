import React from 'react';
import { CardPage } from '@src/shared/components/CardPage';
import type { modePage } from '../utils/mixMode';

// 使用同一组底图和色层，让预览与头像合成使用相同的 CSS 混合算法。
function Preview({ mode }: { mode: string }) {
  return (
    <div
      style={{
        position: 'relative',
        isolation: 'isolate',
        overflow: 'hidden',
        borderRadius: 12,
        background: 'linear-gradient(#526edf,#ffc8ae 70%)',
      }}
    >
      <svg viewBox="0 0 240 82" style={{ display: 'block', width: '100%' }}>
        <circle cx="166" cy="36" r="23" fill="#fff2a6" />
        <path d="M0 61L57 21L130 70L207 38L240 53V82H0Z" fill="#5461a6" />
        <path d="M0 38Q72 93 152 58T240 63V82H0Z" fill="#202854" />
        <path d="M0 69Q68 60 130 73T240 66V82H0Z" fill="#6fcacc" />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.82,
          background: 'linear-gradient(115deg,#ff667c,#ffcc57 43%,#3984fa 85%)',
          mixBlendMode: mode as React.CSSProperties['mixBlendMode'],
        }}
      />
    </div>
  );
}

export default function BlendModes({ data }: { data: ReturnType<typeof modePage> }) {
  return (
    <CardPage
      scene="tools"
      title="混合模式"
      meta={`第 ${data.page} / ${data.pages} 页 · 当前 ${data.current}`}
      footer="点选下方模式切换效果 · 翻页不会更改设置"
    >
      <div className="cc-grid">
        {data.items.map((item) => (
          <div
            key={item.id}
            className="cc-tile"
            style={item.active ? { borderColor: 'var(--accent)', background: 'var(--tint)' } : undefined}
          >
            <Preview mode={item.name} />
            <div className="cc-row" style={{ margin: '12px 0 4px', gap: 6 }}>
              <span className="cc-bullet">{item.id}</span>
              <b className="cc-text">{item.desc}</b>
              {item.active && <span className="cc-pill">使用中</span>}
            </div>
            <div className="cc-accent" style={{ fontSize: 14, marginBottom: 5 }}>
              {item.name}
            </div>
            <div className="cc-caption">{item.detail}</div>
          </div>
        ))}
      </div>
    </CardPage>
  );
}
