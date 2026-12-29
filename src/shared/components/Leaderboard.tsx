import React from 'react';
import { CardPage, Avatar, Metrics, Section } from './CardPage';

type Person = { name: string; avatar?: string };
type Row = { people: Person[]; score: number; stars?: string };
export interface PageData<T> {
  list: T[];
  currentUserId: number;
  currentPage: number;
  sliceNum: number;
  playerSum?: number;
  myRank?: number;
  mine?: T;
}
interface Props {
  kind: 'meme' | 'love' | 'luck';
  page: PageData<Row>;
  pages?: number;
}
const info = {
  meme: ['懂王排行', '我的积分', '分', '本群玩家', '回答第一道题，来争夺懂王称号吧'],
  love: ['亲密排行', '亲密值', '点', '全部伴侣', '还没有伴侣上榜，试试「娶群友」'],
  luck: ['运势财富榜', '我的碎片', '个', '本群玩家', '抽一次今日运势，收集你的第一枚碎片'],
};
function Faces({ people, size }: { people: Person[]; size: number }) {
  return (
    <div style={{ display: 'flex', paddingLeft: people.length === 2 ? 9 : 0 }}>
      {people.map((p, i) => (
        <div key={i} style={{ display: 'flex', marginLeft: people.length === 2 ? -9 : 0 }}>
          <Avatar name={p.name} src={p.avatar} size={size} />
        </div>
      ))}
    </div>
  );
}
const names = (r: Row) => r.people.map((p) => p.name).join(' ♡ ');
const value = (r: Row) => r.score.toLocaleString('en-US', { maximumFractionDigits: 2 });
const medals = ['#e7a227', '#8a9cba', '#c47c4d'];
export function Leaderboard({ kind, page: p, pages }: Props) {
  const [title, label, unit, scope, empty] = info[kind];
  const start = (p.currentPage - 1) * p.sliceNum;
  const mine = p.mine ?? p.list[p.currentUserId];
  const myRank = p.myRank ?? (mine ? start + p.currentUserId + 1 : 0);
  const total = p.playerSum ?? p.list.length;
  const podium = kind === 'meme' && !start && p.list.length >= 3;
  return (
    <CardPage
      scene={kind === 'love' ? 'love' : 'rank'}
      title={title}
      meta={
        scope +
        ' · 第 ' +
        p.currentPage +
        ' / ' +
        (pages ?? Math.max(1, Math.ceil(total / p.sliceNum))) +
        ' 页'
      }
      footer={
        kind === 'meme'
          ? '下一题，等你抢答'
          : kind === 'love'
            ? '每一次互动，都在记录你们的故事'
            : '每 7 个碎片可用于一次改命'
      }
    >
      <Metrics
        items={[
          [kind === 'love' ? '我们的排名' : '我的排名', myRank ? '#' + myRank : '未上榜'],
          [label, mine ? value(mine) : '—'],
          [kind === 'love' ? '上榜伴侣' : '上榜人数', total + (kind === 'love' ? ' 对' : ' 人')],
        ]}
      />
      {podium && (
        <div style={{ display: 'flex', alignItems: 'end', gap: 7, marginTop: 20 }}>
          {[1, 0, 2].map((i) => {
            const row = p.list[i];
            return (
              <div key={i} className="cc-center cc-text">
                <svg
                  width="35"
                  height="24"
                  viewBox="0 0 40 26"
                  style={{ display: 'block', margin: '0 auto 3px' }}
                >
                  <path fill={medals[i]} d="M3 6 12 12 20 1 28 12 37 6 33 23H7Z" />
                  <circle cx="20" cy="15" r="3" fill="#fff6d8" />
                </svg>
                <Avatar {...row.people[0]} size={i ? 46 : 60} src={row.people[0].avatar} />
                <div
                  style={{
                    marginTop: 7,
                    padding: '10px 4px',
                    minHeight: i === 0 ? 115 : i === 1 ? 96 : 84,
                    background: 'linear-gradient(180deg,' + medals[i] + '40,var(--paper))',
                    borderRadius: 14,
                    borderTop: '3px solid ' + medals[i],
                  }}
                >
                  <b className="cc-ellipsis">{names(row)}</b>
                  <div className="cc-score">
                    {value(row)} <small>{unit}</small>
                  </div>
                  <small>{['懂王', '先知', '大智若愚'][i]}</small>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Section
        title={kind === 'love' ? '心动榜单' : kind === 'meme' ? '群内积分' : '碎片排行'}
        extra={p.list.length ? `第 ${start + 1}–${start + p.list.length} 名` : ''}
      >
        {!p.list.length ? (
          <div className="cc-panel cc-center">{empty}</div>
        ) : (
          <div className="cc-panel cc-list">
            {p.list.map((row, i) => {
              const n = start + i;
              const own = p.currentUserId === i;
              return (
                <div key={i} className={'cc-row cc-line' + (own ? ' cc-own' : '')}>
                  <b
                    className="cc-bullet"
                    style={n < 3 ? { color: 'white', background: medals[n] } : undefined}
                  >
                    {n + 1}
                  </b>
                  <Faces people={row.people} size={34} />
                  <div className="cc-text">
                    <b>{names(row)}</b>
                    {row.stars && (
                      <div className="cc-accent" style={{ fontSize: 13 }}>
                        {row.stars}
                      </div>
                    )}
                  </div>
                  {own && <span className="cc-pill">{kind === 'love' ? '我们' : '我'}</span>}
                  <b className="cc-score">
                    {value(row)} <small>{unit}</small>
                  </b>
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </CardPage>
  );
}
