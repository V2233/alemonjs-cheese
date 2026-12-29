import React from 'react';
import { getTime } from '@src/shared/utils/index';
import { CardPage } from './CardPage';
type Props = {
  data: { title?: string; description?: string; html: string; avatar?: string; style?: React.CSSProperties };
  theme?: string;
};
export default function HtmlCard({ data }: Props) {
  return (
    <CardPage
      scene="tools"
      logo={data.avatar}
      title={data.title || 'HTML'}
      meta={data.description || getTime(new Date(), 'YYYY.MM.DD HH:mm')}
      footer="奶酪图表"
    >
      <div
        className="cc-panel cc-document"
        style={{ background: '#fff', color: '#21324b', ...data.style }}
        dangerouslySetInnerHTML={{ __html: data.html }}
      />
    </CardPage>
  );
}
