import { Router } from 'alemonjs';
const router = Router.create();
const events = ['message.create', 'private.message.create'] as const;
router.res(
  {
    events: [...events],
    regular:
      /^[#/]?奶酪(?:素材(?:状态)?|(?:安装|更新|检查|修复|卸载|缺失)素材.*|清理缓存|确认素材操作 [a-f0-9-]+|取消素材操作(?: [a-f0-9-]+)?)$/,
  },
  () => import('@src/response/materials/res')
);
router.res({ events: [...events] }, () => import('@src/response/help/res'));
router.res({ events: [...events], regular: /^(\/|#)?(md|mm)/ }, () => import('@src/response/markdown/res'));
router.res(
  {
    events: [...events],
    regular: /^(\/|#)?(今日运势|运气|祝福|诅咒|逆天改命|刷新运势|历史运势|运势财富榜(.*))$/,
  },
  () => import('@src/response/luck/res')
);
router.res(
  {
    events: [...events],
    regular: /^[#/]?第[1-9]\d*页$|头像合成帮助|搜索图片|获取图片(.*)|混合模式(.*)|合成头像(.*)/,
  },
  () => import('@src/response/uni_emotions/res')
);
router.res(
  {
    events: [...events],
    regular:
      /^(\/|#)?((娶|嫁)群友|闹离婚|确认离婚|强(娶|嫁)|我对象呢|抢群友|亲密排行|(老婆|老公)(亲亲|羞羞|打你|做饭|买买))/,
  },
  () => import('@src/response/marry/res')
);
router.res(
  {
    events: [...events],
    regular:
      /^(?:\/|#)?奶酪(?:答题 \d+|结束) @[a-f0-9-]+$|看图识梗|^[#/]?结束$|懂王排行|识梗难度设置(.*)|^[#/]?\d+$/,
  },
  () => import('@src/response/meme/res')
);
router.res({ events: [...events], regular: /奶酪设置/ }, () => import('@src/response/setting/res'));
export default router.define;
