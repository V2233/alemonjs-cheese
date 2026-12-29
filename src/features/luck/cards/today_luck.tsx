import React from 'react';
import { join } from 'node:path';
import { pluginInfo } from '@src/package';
import { getTime } from '@src/shared/utils/index';
import { CardPage, Avatar, Section } from '@src/shared/components/CardPage';
interface Sign {
  fortuneSummary: string;
  signText: string;
  unSignText: string;
}
interface Fortune extends Sign {
  luckData: Sign & { luckyCharm: string };
  tip: string;
  avator: string;
  name?: string;
  starCount: number;
  luckyStar: string;
  starcolor: string;
  bgUrl?: string;
  debris?: number;
}
export default function TodayLuck({ data: d }: { data: Fortune; theme?: string }) {
  const charm = d.luckData.luckyCharm;
  const count = d.debris;
  const name = d.name || '今日签主';
  return (
    <CardPage
      banner
      scene="sky"
      title="今日运势"
      meta={getTime(new Date(), 'YYYY.MM.DD')}
      footer="愿这一签，给今天添一点好运"
    >
      <div className="cc-panel cc-scroll">
        <div className="cc-row">
          <Avatar src={d.avator} name={name} size={58} />
          <div className="cc-text">
            <b>{name}</b>
            <div className="cc-accent" style={{ fontSize: 22, letterSpacing: 2 }}>
              {d.luckyStar}
            </div>
          </div>
          <div className="cc-seal">{d.luckData.fortuneSummary}</div>
        </div>
        <div className="cc-note">{d.signText}</div>
        <div className="cc-row" style={{ margin: '15px 0 6px' }}>
          <b>鸣神签</b>
          <span className="cc-pill">{d.fortuneSummary}</span>
        </div>
        <p className="cc-caption">{d.unSignText}</p>
      </div>
      <Section title="御神签" extra={'星运 ' + d.starCount + ' / 7'}>
        <div className="cc-panel">
          <p>{d.luckData.signText}</p>
          <div
            className="cc-row"
            style={{ borderTop: '1px solid var(--line)', marginTop: 15, paddingTop: 15 }}
          >
            <img
              style={{
                width: 96,
                flexShrink: 0,
                height: 96,
                objectFit: 'contain',
                background: 'var(--tint)',
                borderRadius: 20,
              }}
              src={join(pluginInfo.PUBLIC_PATH, 'apps/luck/luckySignName', charm + '.png')}
            />
            <div className="cc-text">
              <b className="cc-accent">幸运物 · {charm}</b>
              <p className="cc-caption">{d.luckData.unSignText}</p>
            </div>
          </div>
        </div>
      </Section>
      <Section title="命运碎片" extra={count != null && `持有 ${count} 个`}>
        <div className="cc-panel">
          {count != null && (
            <>
              <div className="cc-row">
                <b>{count >= 7 ? '已集齐 7 个碎片' : `再收集 ${7 - count} 个就集齐了`}</b>
                <span className="cc-score">{Math.min(count, 7)} / 7</span>
              </div>
              <div style={{ display: 'flex', gap: 6, margin: '10px 0 14px' }}>
                {Array.from({ length: 7 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 14,
                      clipPath: 'polygon(12% 0,100% 0,88% 100%,0 100%)',
                      flex: 1,
                      borderRadius: 10,
                      background: i < count ? 'var(--accent)' : 'var(--tint)',
                    }}
                  />
                ))}
              </div>
            </>
          )}
          <p className="cc-caption" style={{ whiteSpace: 'pre-line' }}>
            {d.tip}
          </p>
        </div>
      </Section>
    </CardPage>
  );
}
