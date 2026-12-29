import cssGithub from '@src/shared/styles/markdown/github-markdown.css';
import cssVars from '@src/shared/styles/markdown/github-var.css';
import cssHighlight from '@src/shared/styles/markdown/highlight.css';
import Cfg from '@src/app/config';
import { getTime } from '@src/shared/utils/index';
import React from 'react';
import { CardPage } from '@src/shared/components/CardPage';

interface Doc {
  title?: string;
  description?: string;
  html: string;
  avatar?: string;
}
export default function Markdown({ data }: { data: Doc; theme?: string }) {
  return (
    <CardPage
      scene="tools"
      logo={data.avatar}
      title={data.title || 'Markdown'}
      meta={data.description || getTime(new Date(), 'YYYY.MM.DD HH:mm')}
      styles={[cssVars, cssGithub, cssHighlight]}
      footer="奶酪排版"
    >
      <div className="cc-panel cc-document">
        <article
          className="markdown-body"
          data-theme={Cfg.getConfig('theme').model}
          dangerouslySetInnerHTML={{ __html: data.html }}
        />
      </div>
    </CardPage>
  );
}
