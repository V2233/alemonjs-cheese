import css_output from '@src/shared/styles/main.css';
import css_github from '@src/shared/styles/markdown/github-markdown.css';
import css_github_var from '@src/shared/styles/markdown/github-var.css';
import css_highlight from '@src/shared/styles/markdown/highlight.css';
import { hexToRgb } from '@src/shared/utils/index';
import Cfg from '@src/app/config';
import { getTime } from '@src/shared/utils/index';
import { LinkStyleSheet } from 'jsxp';
import React from 'react';

import { Container, HeaderBox, Item, TabLable, Template } from '@src/shared/components/common';

interface IData {
  title?: string;
  description?: string;
  html: string;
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

  const themeCfg = Cfg.getConfig('theme');

  const maskColor = hexToRgb(
    themeCfg.mask_color,
    themeCfg.mask_opacity < 0.5 ? 0.3 : themeCfg.mask_opacity - 0.2
  );

  const outerCss = `
        <style>       
        .markdown-body[data-theme="custom"] {
            --bgColor-muted: ${maskColor};
            --bgColor-attention-muted: ${maskColor};
            --bgColor-neutral-muted: ${maskColor};
        }
        </style>
    `;

  return (
    <Template
      theme={theme}
      styleSheet={[css_output, css_highlight]}
      globalStyle={
        <>
          <LinkStyleSheet src={css_github_var} />
          <div dangerouslySetInnerHTML={{ __html: outerCss }} />
          <LinkStyleSheet src={css_github} />
        </>
      }
    >
      <Container>
        <HeaderBox title={data.title || 'Markdown'} description={data.description} />
        <div className="data_box">
          <TabLable text={currentTime} />
          <div className="list">
            <Item classname="itemOne" style={{ width: 'calc(100% - 10px)' }}>
              <div className="markdown-body w-full" data-theme={themeCfg.model}>
                <div dangerouslySetInnerHTML={{ __html: data.html }} />
                <script type="module">
                  ` import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.esm.min.mjs';
                  mermaid.initialize({}); `
                </script>
              </div>
            </Item>
          </div>
        </div>
      </Container>
    </Template>
  );
}
