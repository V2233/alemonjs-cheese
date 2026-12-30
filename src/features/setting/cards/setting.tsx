import { settingPages } from '../pages';
import React from 'react';
import type Cfg from '@src/app/config';
import { CardPage, Section } from '@src/shared/components/CardPage';

export default function Setting({
  data,
  page,
  changed,
}: {
  data: typeof Cfg.description;
  page?: string;
  changed?: string;
  theme?: string;
}) {
  const pages = settingPages(data);
  const selected = pages.find((p) => p.name === page);
  const example = selected?.group.value.some((field) => field.prop === 'luck_animation')
    ? '/奶酪设置改命动画等待时间3'
    : '/奶酪设置主题模式dark';
  return (
    <CardPage
      title={selected ? '设置 · ' + selected.name : '奶酪设置'}
      scene="tools"
      meta={selected ? '修改方式：/奶酪设置 + 设置项 + 值' : '选择分类查看当前值与设置方法'}
      footer="仅机器人主人可修改设置"
    >
      <div className="cc-tile">
        <small>指令示例</small>
        <b className="cc-accent">{example}</b>
      </div>
      {!selected && (
        <Section title="设置目录" extra={pages.length + ' 页'}>
          <div className="cc-panel cc-list">
            {pages.map(({ name, command, group }, i) => (
              <div className="cc-line" key={command}>
                <div className="cc-row">
                  <b>
                    <span className="cc-accent">0{i + 1} · </span>
                    {name}
                  </b>
                  <span className="cc-pill">{command}</span>
                </div>
                <small>{group.value.map((p) => (p.prop === 'api_key' ? '密钥' : p.title)).join(' · ')}</small>
              </div>
            ))}
          </div>
        </Section>
      )}
      {(selected ? [selected.group] : []).map((group) => (
        <Section key={group.key} title={group.title} extra={group.value.length + ' 项'}>
          <div className="cc-panel cc-list">
            {group.value.map((p) => {
              const value = p.prop === 'api_key' ? '已隐藏' : String(p.value ?? '') || '未设置';
              const wide = value.length > 15;
              return (
                <div
                  key={p.prop}
                  style={
                    changed === p.prop
                      ? {
                          background: 'var(--tint)',
                          borderRadius: 12,
                          padding: '12px',
                          borderLeft: '4px solid var(--accent)',
                        }
                      : undefined
                  }
                  className={'cc-line' + (wide ? '' : ' cc-row')}
                >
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
