import React from 'react';
import type { IGengItem } from '@src/features/meme/types';
import { Avatar, CardPage, Section } from '@src/shared/components/CardPage';
interface Question {
  url: string;
  timeout?: boolean;
  tip: string;
  choices?: IGengItem[];
  avatar?: string;
  name?: string;
  correct?: boolean;
  answer?: string;
  points?: number;
  score?: number;
  interval?: number;
  seconds?: number;
  level?: string;
}
export default function MemeQs({ data: d }: { data: Question; theme?: string }) {
  const playing = !!d.choices;
  const title = playing ? '看图识梗' : d.correct ? '答对啦！' : '答案揭晓';
  const meta =
    playing && d.seconds != null
      ? `${d.level} · 限时 ${d.seconds} 秒 · 答对 +${d.points} 分`
      : playing
        ? d.tip
        : d.timeout
          ? `${d.level} · 答对 +${d.points} 分`
          : '本轮结束';
  const dense = (d.choices?.length ?? 0) >= 8;
  return (
    <CardPage
      banner={playing}
      scene={playing ? 'quiz' : d.correct ? 'rank' : 'quiz'}
      title={title}
      meta={meta}
      footer={
        d.timeout
          ? '发送 /看图识梗 再来一题'
          : playing
            ? '首个有效回答计分 · 序号从 0 开始'
            : '发送「/结束」可停止竞答'
      }
    >
      <div className="cc-panel cc-center cc-frame">
        <img
          style={{
            display: 'block',
            width: '100%',
            maxHeight: playing ? (dense ? 265 : 340) : 285,
            objectFit: 'contain',
            borderRadius: 12,
          }}
          src={d.url}
        />
        {!playing && d.answer && (
          <div style={{ padding: '16px 0 8px' }}>
            <small>正确答案</small>
            <div className="cc-title">{d.answer}</div>
          </div>
        )}
      </div>
      {playing ? (
        <Section title="你认出这个梗了吗？" extra={d.choices.length + ' 选 1'}>
          <div className="cc-grid" style={{ gap: dense ? 6 : 10 }}>
            {d.choices.map((choice, i) => (
              <div
                className="cc-tile cc-row cc-option"
                key={i}
                style={{
                  padding: dense ? '7px 10px' : '10px 12px',
                  gridColumn: Array.from(choice.title).length > 16 ? '1/-1' : undefined,
                  justifyContent: 'flex-start',
                }}
              >
                <span className="cc-bullet">{i}</span>
                <b>{choice.title}</b>
              </div>
            ))}
          </div>
        </Section>
      ) : d.timeout ? null : (
        <div
          className="cc-panel cc-row"
          style={{ marginTop: 15, borderLeft: `6px solid ${d.correct ? '#14b883' : '#ff8057'}` }}
        >
          <Avatar src={d.avatar} name={d.name || '我'} size={48} />
          {d.score != null ? (
            <>
              <div className="cc-text">
                <b>{d.name}</b>
                <div className="cc-muted">
                  当前 {d.score} 分 · {d.interval} 秒后下一题
                </div>
              </div>
              <b className="cc-score" style={{ fontSize: d.correct ? 34 : 18 }}>
                {d.correct ? '+' + d.points : '本轮未得分'}
              </b>
            </>
          ) : (
            <div style={{ whiteSpace: 'pre-wrap' }}>{d.tip}</div>
          )}
        </div>
      )}
    </CardPage>
  );
}
