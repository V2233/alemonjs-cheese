import css_output from '@src/shared/styles/main.css';
import type { IGengItem } from '@src/features/meme/types';
import Cfg from '@src/app/config';
import { getTime } from '@src/shared/utils/index';
import React from 'react';

import { Container, DataBox, HeaderBox, Item, TabLable, Template } from '@src/shared/components/common';

interface IData {
  url: string;
  tip: string;
  choices?: IGengItem[];
  avatar?: string;
}

type Props = {
  data: IData;
  theme?: string;
};

/**
 * @param param0
 * @returns
 */
export default function App({ data, theme }: Props) {
  const currentTime = getTime();
  const cfg = Cfg.getConfig('theme');
  return (
    <Template theme={theme} styleSheet={[css_output]}>
      <Container>
        <HeaderBox
          title="看图识梗"
          description={data.choices ? `本轮共 ${data.choices.length} 个选项 · 首个有效回答计分` : '本轮结算'}
          avatar={data.avatar}
        />
        <DataBox>
          <TabLable text={currentTime} />
          <div className="list">
            <Item classname="itemOne">
              <img
                className="w-auto rounded-s"
                style={{ maxWidth: '100%', maxHeight: 420, objectFit: 'contain', margin: '0 auto' }}
                src={data.url}
              />
            </Item>
            <Item classname="itemOne">
              <div className="text-3xl font-bold text-wrap mb-2">
                <pre className="whitespace-pre-wrap break-words">{data.tip}</pre>
              </div>
              {data.choices &&
                data.choices.map((choice, index: number) => (
                  <div
                    className="text-2xl font-semibold text-wrap"
                    style={{ display: 'flex', gap: 10, padding: '6px 0', alignItems: 'baseline' }}
                    key={index}
                  >
                    <span
                      style={{
                        backgroundColor: '#' + cfg.mask_color,
                        color: 'white',
                        borderRadius: 8,
                        minWidth: 40,
                        textAlign: 'center',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {index}
                    </span>
                    {choice.title}
                  </div>
                ))}
            </Item>
          </div>
        </DataBox>
      </Container>
    </Template>
  );
}
