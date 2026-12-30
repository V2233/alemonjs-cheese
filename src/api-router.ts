import { bodyParser } from '@koa/bodyparser';
import Router from '@koa/router';
import Cfg from '@src/app/config';
import { saveSettings } from '@src/features/setting/service';

const router = new Router({ prefix: '/api' });
router.use(bodyParser());
router.get('/config', (ctx) => {
  ctx.body = { data: Cfg.description };
});
router.post('/config/set', async (ctx) => {
  try {
    await saveSettings(ctx.request.body as Parameters<typeof saveSettings>[0]);
  } catch {
    ctx.throw(400, '配置项或数据格式错误');
  }
  ctx.body = { data: Cfg.description };
});
export default router;
