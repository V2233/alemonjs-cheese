import React from 'react';
import { CardPage, Avatar, Section } from '@src/shared/components/CardPage';
import type { IFortuneItem, IUserData } from '@src/features/luck/types';
import { getTime } from '@src/shared/utils/index';
interface History {
  playerData: IUserData['list'];
  fortuneList: IFortuneItem[];
  avator: string;
  name?: string;
  fortuneSummary: string;
  luckyStar: string;
  starCount: number;
  starcolor: string;
  bgUrl?: string;
}
export default function LuckHistory({ data: d }: { data: History; theme?: string }) {
  const records = d.playerData
    .filter(({ id }) => d.fortuneList[id])
    .slice(-7)
    .map(({ ts, id }) => ({
      ...d.fortuneList[id],
      date: getTime(new Date(ts), 'MM/DD'),
    }));
  const high = Math.max(0, ...records.map((r) => r.stars));
  const name = d.name || '我的运势';
  const x = (i: number) => 36 + ((i + 0.5) * 382) / records.length;
  const y = (n: number) => 164 - n * 20;
  return (
    <CardPage
      banner
      scene="sky"
      title="历史运势"
      meta={`最近 ${records.length} 次抽签`}
      footer="仅统计有抽签记录的日期"
    >
      <div className="cc-panel cc-row">
        <Avatar src={d.avator} name={name} size={52} />
        <div className="cc-text">
          <b>{name}</b>
          <div className="cc-accent" style={{ fontSize: 20 }}>
            {d.luckyStar}
          </div>
        </div>
        <b className="cc-score">{d.fortuneSummary}</b>
      </div>
      <Section
        title="星运轨迹"
        extra={records.length > 0 && `最高 ${high} 星 · 最低 ${Math.min(...records.map((r) => r.stars))} 星`}
      >
        <div className="cc-panel">
          {records.length ? (
            <svg viewBox="0 0 440 205" style={{ width: '100%', display: 'block', fontSize: 13 }}>
              <defs>
                <linearGradient id="trend" x2="0" y2="1">
                  <stop stopColor="var(--accent)" stopOpacity=".22" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity=".02" />
                </linearGradient>
              </defs>
              {[0, 2, 4, 6, 7].map((n) => (
                <g key={n}>
                  <path d={`M30 ${y(n)}H429`} stroke="var(--line)" strokeDasharray="4 4" />
                  <text x="10" y={y(n) + 5} fill="var(--muted)">
                    {n}
                  </text>
                </g>
              ))}
              <path
                d={`M${x(0)} 164 ${records.map((r, i) => 'L' + x(i) + ' ' + y(r.stars)).join(' ')} L${x(records.length - 1)} 164Z`}
                fill="url(#trend)"
              />
              <polyline
                points={records.map((r, i) => x(i) + ',' + y(r.stars)).join(' ')}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {records.map((r, i) => (
                <g key={i} textAnchor="middle">
                  <circle
                    cx={x(i)}
                    cy={y(r.stars)}
                    r={6}
                    fill={r.stars === high ? '#ffae34' : 'var(--accent)'}
                    stroke="var(--paper)"
                    strokeWidth="2"
                  />
                  <text fill="var(--ink)" fontWeight="700" x={x(i)} y={y(r.stars) - 11}>
                    {r.stars}
                  </text>
                  <text fill="var(--muted)" x={x(i)} y="190">
                    {r.date}
                  </text>
                </g>
              ))}
            </svg>
          ) : (
            '暂时没有抽签记录'
          )}
        </div>
      </Section>
      <Section title="抽签记录" extra="最近一次在前">
        <div className="cc-panel cc-list cc-history">
          {records.reverse().map((r, i) => (
            <div className="cc-row cc-line" style={{ paddingBlock: 7 }} key={i}>
              <small>{r.date}</small>
              <b className="cc-text">{r.summary}</b>
              <span className="cc-accent">
                {'★'.repeat(r.stars)}
                {'☆'.repeat(7 - r.stars)}
              </span>
            </div>
          ))}
        </div>
      </Section>
    </CardPage>
  );
}
