import { saveSettings } from '@src/features/setting/service';
import template from 'cheese:frontend/index.html';
import { join } from 'path';

import { pluginInfo } from '@src/package';
import Cfg from '@src/app/config';

// 被激活的时候。
const activate = (context) => {
  // 创建一个 webview。
  const webView = context.createSidebarWebView(context);
  // 当命令被触发的时候。
  context.onCommand('open.cheese', () => {
    const dir = join(pluginInfo.ROOT_PATH, 'dist');

    const scriptReg = /<script.*?src="(.+?)".*?>/;

    // 创建 webview 路径
    const styleUri = context.createExtensionDir(join(dir, 'assets', 'index.css'));
    const scriptUri = context.createExtensionDir(join(dir, 'assets', 'index.js'));
    const html = template
      .replace(scriptReg, `<script type="module" crossorigin src="${scriptUri}"></script>`)
      .replace('</head>', `<link rel="stylesheet" crossorigin href="${styleUri}"></head>`);
    webView.loadWebView(html);
  });
  // 监听 webview 的消息。
  webView.onMessage(async (data) => {
    // console.log(data)
    try {
      await Cfg.start();
      if (data.type === 'cheese.config.save') {
        await saveSettings(JSON.parse(data.data));
        context.notification('配置保存～');
      } else if (data.type === 'cheese.init') {
        const cfgs = Cfg.description;
        // 发送消息
        webView.postMessage({
          type: 'cheese.config',
          data: cfgs,
        });
      }
    } catch (e) {
      console.error(e);
    }
  });
};

export { activate };
