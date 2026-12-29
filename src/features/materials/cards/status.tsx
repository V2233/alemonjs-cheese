import React from 'react';
import css from '@src/shared/styles/main.css';
import { Template, Container, HeaderBox, DataBox, TabLable } from '@src/shared/components/common';
import type { status } from '@src/infrastructure/materials/index';
export default function MaterialCard({
  data,
}: {
  data: { packs: ReturnType<typeof status>[]; cache: string; missing: number };
}) {
  return (
    <Template styleSheet={[css]}>
      <Container>
        <HeaderBox title="奶酪素材" description="资源管理 · 机器人主人" />
        {data.packs.map((p) => (
          <DataBox key={p.title}>
            <TabLable text={p.title === '识梗' ? '看图识梗' : '运势动画'} />
            <div style={{ padding: '12px 20px 20px' }}>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19, fontWeight: 600 }}
              >
                <span>{p.source}</span>
                <span>
                  {p.count} / {p.total} 张
                </span>
              </div>
              <div style={{ margin: '14px 0', background: '#9994', height: 7, borderRadius: 6 }}>
                <div
                  style={{
                    background: '#f59b29',
                    width: (p.count / p.total) * 100 + '%',
                    height: 7,
                    borderRadius: 6,
                  }}
                />
              </div>
              <div>
                完整包 {p.mb} MiB · {p.title === '识梗' ? '支持数字与按钮抢答' : '未安装时跳过动画'}
              </div>
            </div>
          </DataBox>
        ))}
        <DataBox>
          <div style={{ padding: 18 }}>
            动态缓存 {data.cache} MiB · 缺失记录 {data.missing} 条
          </div>
        </DataBox>
      </Container>
    </Template>
  );
}
