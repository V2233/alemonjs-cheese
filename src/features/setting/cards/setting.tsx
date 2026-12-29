import React from 'react';
import type Cfg from '@src/app/config';
import { CardPage, Section } from '@src/shared/components/CardPage';

export default function Setting({ data }: { data: typeof Cfg.description; theme?: string }) {
  return (
    <CardPage title="奶酪设置" scene="tools" meta="奶酪设置 + 设置项 + 值" footer="仅机器人主人可修改设置">
      <div className="cc-tile">
        <small>指令示例</small>
        <b className="cc-accent">奶酪设置主题模式dark</b>
      </div>
      {data.map((group) => (
        <Section key={group.key} title={group.title} extra={group.value.length + ' 项'}>
          <div className="cc-panel cc-list">
            {group.value.map((p) => {
              const value = p.prop === 'api_key' ? '已隐藏' : String(p.value ?? '') || '未设置';
              const wide = value.length > 15;
              return (
                <div key={p.prop} className={'cc-line' + (wide ? '' : ' cc-row')}>
                  <div className="cc-text">
                    <b>{p.title}</b>
                    <div className="cc-muted">{p.desc}</div>
                  </div>
                  {typeof p.value === 'boolean' ? (
                    <div className="cc-row">
                      <small>{p.value ? '开启' : '关闭'}</small>
                      <div
                        style={{
                          width: 39,
                          padding: 3,
                          borderRadius: 20,
                          background: p.value ? 'var(--accent)' : 'var(--muted)',
                        }}
                      >
                        <div
                          style={{
                            height: 16,
                            width: 16,
                            borderRadius: 12,
                            background: 'var(--paper)',
                            marginLeft: p.value ? 'auto' : 0,
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={wide ? 'cc-note' : 'cc-pill'}>{value}</div>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
      ))}
    </CardPage>
  );
}
