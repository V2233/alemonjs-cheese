import React from 'react';
import { HeaderBox } from './common';

export function RankHeader({
  title,
  page,
  pages,
  summary,
}: {
  title: string;
  page: number;
  pages: number;
  summary: string;
}) {
  return (
    <HeaderBox
      title={title}
      description={`${summary} · 第 ${page} / ${Math.max(1, pages)} 页`}
      style={{ background: 'rgba(0, 0, 0, 0)', boxShadow: '0 5px 10px 0 rgb(255 255 255 / 20%)' }}
      titleStyle={{ fontFamily: 'NZBZ', fontSize: '40px', fontWeight: 500 }}
    />
  );
}
