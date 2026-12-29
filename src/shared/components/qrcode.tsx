import { getTime } from '@src/shared/utils/index';
import React from 'react';
import { CardPage } from './CardPage';

interface IData {
  url: string;
  title: string;
  desc?: string;
  avatar?: string;
}

type Props = {
  data: IData;
  theme?: string;
};

export default function QRCode({ data }: Props) {
  return (
    <CardPage scene="tools" title={data.title} meta={data.desc} logo={data.avatar} footer={getTime()}>
      <div className="cc-panel cc-center" style={{ background: '#fff', padding: 26 }}>
        <img
          src={data.url}
          style={{ maxWidth: '100%', display: 'block', margin: 'auto', imageRendering: 'pixelated' }}
        />
      </div>
    </CardPage>
  );
}
