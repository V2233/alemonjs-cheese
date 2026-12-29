import React from 'react';
import { CardPage, Avatar } from '@src/shared/components/CardPage';
import { Heart, Spark } from '@src/shared/components/Mascot';
import { getTime } from '@src/shared/utils/index';
interface Pair {
  people: { name: string; avatar?: string }[];
  favor: number;
  createdAt?: number;
}
export default function Couple({ data: d }: { data: Pair }) {
  const start =
    d.createdAt && d.createdAt >= 1e12 && d.createdAt <= Date.now() ? new Date(d.createdAt) : undefined;
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  const days = start ? 1 + day(new Date()) - day(start) : 0;
  return (
    <CardPage
      title="今日缘分"
      banner
      scene="love"
      meta={start ? '相遇于 ' + getTime(start, 'YYYY.MM.DD') : '两个人的心动记录'}
      footer="今天也要好好相处呀"
    >
      <div
        className="cc-panel cc-center cc-postcard"
        style={{ padding: '30px 22px', background: 'linear-gradient(165deg,var(--paper) 45%,var(--tint))' }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 75px 1fr', alignItems: 'start' }}>
          {d.people.map((person, i) => (
            <React.Fragment key={i}>
              {i === 1 && (
                <svg style={{ marginTop: 8 }} viewBox="0 0 80 80">
                  <g transform="translate(40 40) rotate(-9)">
                    <Heart />
                  </g>
                  <Spark x={14} y={19} r={6} fill="#ffc446" />
                  <Spark x={66} y={59} r={4} fill="var(--accent)" />
                </svg>
              )}
              <div style={{ minWidth: 0 }}>
                <Avatar src={person.avatar} name={person.name} size={96} />
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 12 }}>{person.name}</div>
              </div>
            </React.Fragment>
          ))}
        </div>
        <div style={{ margin: '22px 0', borderTop: '2px dashed var(--line)' }} />
        <div className="cc-row" style={{ justifyContent: 'space-evenly' }}>
          <div>
            <div className="cc-caption">我们的亲密值</div>
            <div className="cc-big" style={{ margin: '8px 0 15px' }}>
              {Number(d.favor.toFixed(2))}
            </div>
          </div>
          {start && (
            <div style={{ borderLeft: '1px solid var(--line)', paddingLeft: 28 }}>
              <div className="cc-caption">相伴天数</div>
              <div className="cc-big" style={{ margin: '8px 0 15px' }}>
                {days}
                <small> 天</small>
              </div>
            </div>
          )}
        </div>
      </div>
    </CardPage>
  );
}
