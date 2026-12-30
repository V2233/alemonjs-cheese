import React from 'react';
import { CardPage, Avatar } from '@src/shared/components/CardPage';
import { Heart, Spark } from '@src/shared/components/Mascot';
import { getTime } from '@src/shared/utils/index';
interface Pair {
  kind?: 'new' | 'farewell';
  endedAt?: number;
  people: { name: string; avatar?: string }[];
  favor: number;
  createdAt?: number;
}
export default function Couple({ data: d }: { data: Pair }) {
  const start =
    d.createdAt && d.createdAt >= 1e12 && d.createdAt <= Date.now() ? new Date(d.createdAt) : undefined;
  const day = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  const days = start ? 1 + day(new Date()) - day(start) : 0;
  const goodbye = d.kind === 'farewell';
  return (
    <CardPage
      title={goodbye ? '相伴纪念' : d.kind === 'new' ? '今日结缘' : '今日缘分'}
      banner
      scene="love"
      meta={
        goodbye
          ? (start ? getTime(start, 'YYYY.MM.DD') + ' — ' : '结束于 ') +
            getTime(new Date(d.endedAt), 'YYYY.MM.DD')
          : start
            ? '相遇于 ' + getTime(start, 'YYYY.MM.DD')
            : '两个人的心动记录'
      }
      footer={
        goodbye ? '这段缘分已落幕' : d.kind === 'new' ? '从今天起，一起写下新的故事' : '今天也要好好相处呀'
      }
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
            <div className="cc-caption">{goodbye ? '最终亲密值' : '我们的亲密值'}</div>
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

export function Agreement({ data }: { data: { a: string; b: string; favor: string } }) {
  return (
    <CardPage
      scene="love"
      title="离婚协议书"
      meta="等待确认 · 关系仍然有效"
      footer="如要继续，请手动发送 /确认离婚"
    >
      <div className="cc-panel">
        {[
          ['甲方', data.a],
          ['乙方', data.b],
          ['当前亲密值', data.favor],
        ].map(([label, value]) => (
          <div
            key={label}
            className="cc-row"
            style={{ padding: '12px 0', borderBottom: '1px dashed var(--line)' }}
          >
            <span className="cc-muted" style={{ minWidth: 100 }}>
              {label}
            </span>
            <b className="cc-text" style={{ textAlign: 'right', overflowWrap: 'anywhere' }}>
              {value}
            </b>
          </div>
        ))}
        <p className="cc-accent" style={{ marginTop: 20, fontWeight: 700 }}>
          确认后将解除关系，亲密值清零。
        </p>
      </div>
    </CardPage>
  );
}

export function Favor({
  data,
}: {
  data: { change: string; favor: string; seconds: number; milestone: string; names: string };
}) {
  return (
    <CardPage
      scene="love"
      title={data.milestone}
      meta={'本次冷却 ' + data.seconds + ' 秒'}
      footer="发送 /我对象呢 查看相伴天数"
    >
      <div className="cc-panel cc-center">
        <b style={{ overflowWrap: 'anywhere' }}>{data.names}</b>
        <div className="cc-row" style={{ marginTop: 20, justifyContent: 'space-evenly' }}>
          <div className="cc-center">
            <div className="cc-caption">当前亲密值</div>
            <div className="cc-big">{data.favor}</div>
          </div>
          <svg width="54" height="54" viewBox="-40 -40 80 80">
            <Heart />
          </svg>
          <div className="cc-center">
            <div className="cc-caption">本次变化</div>
            <div className="cc-big">{data.change}</div>
          </div>
        </div>
      </div>
    </CardPage>
  );
}
