import css_emotion from '@src/shared/styles/emotion/emotion.css';
import css_output from '@src/shared/styles/main.css';
import type { IEmoDetail } from '@src/features/uni_emotions/types';
import { CardPage, Section } from '@src/shared/components/CardPage';
import React from 'react';

import { Template } from '@src/shared/components/common';
type ListProps = {
  data: {
    list: IEmoDetail[];
    pageNo: number;
  };
  theme?: string;
};

type EmoProps = {
  data: {
    originUrl: string;
    maskUrl: string;
    mixBlendMode: any;
  };
  theme?: string;
};

/**
 * 宽高
 * @param param0
 * @returns
 */
export function MakeEmo({ data, theme }: EmoProps) {
  return (
    <Template styleSheet={[css_output, css_emotion]} theme={theme}>
      <div style={{ height: '530px', width: '100%' }}>
        <div
          className="mask1"
          style={{
            backgroundImage: `url(${encodeURI(data.originUrl)})`,
            maskImage: `url(${data.maskUrl})`,
            WebkitMaskImage: `url(${data.maskUrl})`,
          }}
        ></div>
        <img className="mask2" src={data.maskUrl} style={{ mixBlendMode: data.mixBlendMode }} />
      </div>
    </Template>
  );
}

export function EmoList({ data }: ListProps) {
  return (
    <CardPage title="头像合成" scene="tools" meta="点序号预览，或发送「/合成头像0」" footer="合成时可 @群友">
      <Section title="背景素材" extra={'第 ' + (data.pageNo + 1) + ' 页'}>
        <div className="cc-grid" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
          {data.list.map((pic) => (
            <div key={pic.id} className="cc-tile cc-center" style={{ padding: 6 }}>
              <img
                src={pic.url}
                style={{
                  width: '100%',
                  aspectRatio: '1',
                  objectFit: 'contain',
                  display: 'block',
                  marginBottom: 4,
                  background: 'repeating-conic-gradient(var(--line) 0 25%,transparent 0 50%) 0/16px 16px',
                  borderRadius: 10,
                }}
              />
              <span className="cc-pill">ID {pic.id}</span>
            </div>
          ))}
        </div>
      </Section>
    </CardPage>
  );
}
