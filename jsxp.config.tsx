import React from 'react';
import { defineConfig } from 'jsxp';
import Help from './src/features/help/cards/help';

export default defineConfig({
  routes: {
    '/': {
      component: <Help data={{ title: '奶酪帮助', desc: '功能一览', list: [{ title: '运势', list: [{ label: '/今日运势', desc: '查看今日运势' }] }] }} />,
    },
  },
});
