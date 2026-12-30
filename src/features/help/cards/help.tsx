import { Hub } from './Hub';
import { MaterialHelp } from '@src/features/materials/cards/help';
import React from 'react';
import { CardPage, Section } from '@src/shared/components/CardPage';
import { pluginInfo } from '@src/package';
import { join } from 'node:path';
interface Menu {
  title: string;
  desc: string;
  list: { title: string; desc?: string; list: { label: string; desc: string }[] }[];
  materials?: boolean;
  overview?: boolean;
  avatars?: boolean;
  tools?: boolean;
  category?: string;
  width?: string;
  logo?: string;
  logo_img?: string;
}
export default function Help({ data: d }: { data: Menu; theme?: string }) {
  const scene = ({ 运势: 'sky', 识梗: 'quiz', 群友: 'love', 工具: 'tools' } as const)[d.category];
  const dedicated = d.materials && !d.list.length;
  const builtin = d.logo_img === join(pluginInfo.PUBLIC_PATH, 'cheese.png');
  return (
    <CardPage
      banner={!!scene && scene !== 'tools'}
      scene={dedicated ? 'mint' : scene || 'menu'}
      title={d.category && scene ? d.category + '帮助' : d.title}
      meta={
        d.overview
          ? '点击下方分类，查看完整指令'
          : dedicated
            ? '查看素材状态，按需管理素材包'
            : builtin
              ? '发送指令或点击下方按钮'
              : d.desc
      }
      logo={builtin ? undefined : d.logo_img}
      width={d.width}
      footer={
        d.logo ||
        (d.overview
          ? '群里试试 /今日运势 或 /看图识梗'
          : d.category
            ? '发送 /奶酪帮助 返回功能导航'
            : '发送指令或点击下方按钮')
      }
    >
      {d.overview ? (
        <Hub avatars={!!d.avatars} />
      ) : (
        d.list.map((group, i) => (
          <Section
            title={group.title}
            extra={group.desc || String(group.list.length).padStart(2, '0') + ' 项'}
            key={i}
          >
            <div className="cc-grid">
              {group.list.map((p, j) => (
                <div
                  className="cc-tile"
                  key={j}
                  style={{
                    gridColumn: group.list.length % 2 && j === group.list.length - 1 ? '1/-1' : undefined,
                  }}
                >
                  <b style={{ fontSize: p.label?.length > 10 ? 15 : 17 }}>
                    {p.label?.startsWith('/') ? (
                      <>
                        <span className="cc-accent">/</span>
                        {p.label.slice(1)}
                      </>
                    ) : (
                      p.label
                    )}
                  </b>
                  <small>{p.desc}</small>
                </div>
              ))}
            </div>
          </Section>
        ))
      )}
      {d.tools && (
        <div className="cc-tile cc-row" style={{ marginTop: 12 }}>
          <b>素材管理</b>
          <span className="cc-pill">/奶酪帮助 素材</span>
        </div>
      )}
      {d.materials && <MaterialHelp />}
    </CardPage>
  );
}
