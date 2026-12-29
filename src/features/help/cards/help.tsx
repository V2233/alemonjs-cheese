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
  width?: string;
  logo?: string;
  logo_img?: string;
}
export default function Help({ data: d }: { data: Menu; theme?: string }) {
  const dedicated = d.materials && !d.list.length;
  const builtin = d.logo_img === join(pluginInfo.PUBLIC_PATH, 'cheese.png');
  return (
    <CardPage
      scene={dedicated ? 'mint' : 'menu'}
      title={d.title}
      meta={dedicated ? '查看素材状态，按需管理素材包' : builtin ? '选一个玩法，今天也一起玩吧' : d.desc}
      logo={builtin ? undefined : d.logo_img}
      width={d.width}
      footer={d.logo || '发送指令或点击下方按钮'}
    >
      {d.list.map((group, i) => (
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
                <b>
                  <span className="cc-accent" style={{ marginRight: 6 }}>
                    ·
                  </span>
                  {p.label}
                </b>
                <small>{p.desc}</small>
              </div>
            ))}
          </div>
        </Section>
      ))}
      {d.materials && <MaterialHelp />}
    </CardPage>
  );
}
