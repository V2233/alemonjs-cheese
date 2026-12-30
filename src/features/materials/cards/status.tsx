import { BannerArt } from '@src/shared/components/BannerArt';
import React from 'react';
import { Bar, CardPage, Metrics, Section } from '@src/shared/components/CardPage';
import type { status } from '@src/infrastructure/materials/index';

export default function MaterialCard({
  data,
}: {
  data: { packs: ReturnType<typeof status>[]; cache: string; missing: number; results?: string[] };
}) {
  const installed = data.packs.reduce((n, p) => n + p.count, 0);
  return (
    <CardPage scene="mint" title="奶酪素材" meta="资源管理 · 机器人主人" footer="清理缓存会保留已安装的素材">
      {!!data.results?.length && (
        <div className="cc-panel" style={{ marginBottom: 14 }}>
          <b className="cc-accent">操作结果</b>
          {data.results.map((line, index) => (
            <div key={index} style={{ marginTop: 8, overflowWrap: 'anywhere' }}>
              {line}
            </div>
          ))}
        </div>
      )}
      <Metrics
        items={[
          ['已有素材', installed + ' 张'],
          ['动态缓存', data.cache + ' MiB'],
          ['缺失记录', data.missing + ' 条'],
        ]}
      />
      <Section title="素材包" extra={data.packs.length + ' 个'}>
        {data.packs.map((p) => (
          <div className="cc-panel" key={p.title} style={{ marginBottom: 12 }}>
            <div className="cc-row">
              <div className="cc-pack" style={{ background: p.title === '识梗' ? '#d26832' : '#516abb' }}>
                <BannerArt name={p.title} />
              </div>
              <b className="cc-text" style={{ fontSize: 20 }}>
                {p.title === '识梗' ? '看图识梗' : '运势动画'}
              </b>
              <span className="cc-pill">{p.source}</span>
            </div>
            <div className="cc-row" style={{ marginTop: 16 }}>
              <span>
                <b className="cc-score">{p.count}</b> <small>/ {p.total} 张</small>
              </span>
              <small>完整包 {p.mb} MiB</small>
            </div>
            <Bar value={p.count} max={p.total} />
            <p className="cc-caption">
              {p.title === '识梗'
                ? '题库覆盖四档难度，支持按钮抢答。'
                : '改命时播放幸运物动画，未安装时直接展示结果。'}
            </p>
          </div>
        ))}
      </Section>
    </CardPage>
  );
}
