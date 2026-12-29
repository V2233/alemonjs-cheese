import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'alemonjs-shared-store/better-sqlite3';

test('奶酪插件隔离回归', async (t) => {
  const original = process.cwd();
  const dir = await mkdtemp(join(tmpdir(), 'cheese-test-'));
  process.chdir(dir);
  process.env.ALEMONJS_RUNTIME_STORE_DRIVER = 'file';
  await writeFile('package.json', '{"name":"cheese-test","version":"1.0.0"}');
  const root = '.data/alemonjs-cheese';
  await mkdir(root + '/config', { recursive: true });
  await writeFile(root + '/config/theme.yaml', 'model: dark\nlegacyOption: keep\n');
  for (const name of ['luck', 'meme', 'marry']) {
    const folder = root + '/' + name + '-data';
    await mkdir(folder, { recursive: true });
    const db = new Database(folder + '/' + name + 'DB.sqlite');
    db.exec(await readFile(new URL('./fixtures/' + name + '.sql', import.meta.url), 'utf8'));
    db.close();
  }
  const { Expose, getConfig, ResultCode } = await import('alemonjs');
  const { createTestApp } = await import('alemonjs/testing');
  const app = createTestApp({
    config: {
      processor: { repeated_user_time: 0 },
      master_id: ['alice'],
      'alemonjs-cheese': { expose: { enabled: true, allowed_callers: ['test-caller'] } },
    },
  });
  const { default: plugin } = await import('../lib/index.js');
  const { default: cfg } = await import('../lib/app/config.js');
  const luck = await import('../lib/features/luck/store.js');
  const meme = await import('../lib/features/meme/store.js');
  const marriage = await import('../lib/features/marry/service/marriage.js');
  const { matchPartner } = await import('../lib/features/marry/service/match.js');
  const marriageStore = await import('../lib/features/marry/db/index.js');

  try {
    app.actions.on('mention.get', () => [{ code: ResultCode.Ok, data: [] }]);
    app.actions.on('media.resource.capabilities', () => [{ code: ResultCode.Ok, data: {} }]);
    await app.mount(plugin, {}, 'alemonjs-cheese');
    const client = Expose.create();
    const event = (text = '') =>
      app.events.groupMessage({
        platform: 'qq-bot',
        userId: 'alice',
        groupId: 'group-1',
        botId: 'bot-a',
        text,
      });
    async function call(name, input = {}) {
      const { value } = await app.invoke(
        event(),
        () => client.call('cheese', 'alemonjs-cheese', name, input),
        'test-caller'
      );
      assert.equal(value.ok, true, JSON.stringify(value));
      return value.data;
    }
    await t.test('旧版三库与 YAML 升级后仍可读写', () => {
      assert.equal(cfg.getConfig('theme').model, 'dark');
      assert.equal(cfg.getConfig('theme').legacyOption, 'keep');
      assert.ok(cfg.getConfig('theme').width);
      assert.equal(luck.getUser('old').debris, 42);
      assert.equal(luck.getUser('old').list[0].id, 3);
      assert.equal(meme.getPlayer('old-group', 'old').score, 51);
      assert.equal(marriage.findMarriageByUser('old').favor, 42.5);
      for (const db of [luck.db, meme.db, marriageStore.db])
        assert.equal(db.pragma('integrity_check', { simple: true }), 'ok');
    });
    await t.test('Expose 今日运势重复查询不重复发奖励或追加历史', async () => {
      const first = await call('start_luck');
      assert.equal(first.status, 'success');
      assert.ok(first.data.stars >= 0 && first.data.stars <= 7);
      assert.deepEqual((await call('start_luck')).data, first.data);
      assert.equal((await call('get_luck_history')).data.list.length, 1);
    });
    await t.test('匹配排除自己及已婚者，重复请求保留配偶', () => {
      assert.equal(matchPartner('alice', ['old', 'alice', 'bob']).partner, 'bob');
      assert.equal(matchPartner('bob', ['charlie']).partner, 'alice');
      assert.equal(matchPartner('charlie', ['alice', 'bob']).status, 'empty');
    });
    await t.test('Expose 设置难度、发题、聊天结束游戏', async () => {
      await call('set_meme_degree', { degree: '困难' });
      const q = (await call('start_meme')).data;
      assert.equal(q.choices.length, 8);
      assert.ok(q.choices[q.answerIndex]);
      assert.equal(meme.getGroup('group-1').status, 'questioning');
      const result = await app.dispatch(event('结束'));
      assert.deepEqual(result.errors, []);
      assert.equal(meme.getGroup('group-1').status, 'idle');
    });
    await t.test('跨入口抢答只结算一次，困难模式得三分', async () => {
      const { submitAnswer } = await import('../lib/features/meme/service.js');
      const q = (await call('start_meme')).data;
      assert.equal(submitAnswer('group-1', 'alice', q.answerIndex).score, 3);
      assert.equal(submitAnswer('group-1', 'bob', q.answerIndex), null);
      assert.equal(meme.getPlayer('group-1', 'alice').score, 3);
      await app.dispatch(event('结束'));
    });
    await t.test('祝福由发起者消耗次数，目标保留历史长度', async () => {
      const { changeTodayLuck, todayLuck } = await import('../lib/features/luck/service.js');
      const { fortuneList } = await import('../lib/features/luck/rules.js');
      todayLuck('target');
      const actor = luck.ensureUser('sender');
      actor.blessNums = 1;
      luck.saveUser(actor);
      assert.ok(changeTodayLuck(actor, luck.getUser('target'), '祝福'));
      assert.equal(luck.getUser('sender').blessNums, 0);
      const target = luck.getUser('target');
      assert.equal(target.list.length, 1);
      assert.equal(fortuneList[target.list[0].id].stars, 7);
    });
    await t.test('排行榜第 26 名自动定位到第二页', async () => {
      const { rankPage } = await import('../lib/shared/ranking.js');
      const page = rankPage(
        Array.from({ length: 26 }, (_, i) => ({ playerId: String(i) })),
        '25'
      ).data;
      assert.equal(page.currentPage, 2);
      assert.equal(page.currentUserId, 0);
    });
    await t.test('未授权调用者不能发起抽签', async () => {
      const result = await app.invoke(
        event(),
        () => client.call('cheese', 'alemonjs-cheese', 'start_luck', {}),
        'unknown-plugin'
      );
      assert.equal(result.value.ok, false);
    });
    await t.test('Expose 查询已有伴侣，未确认离婚不会删除记录', async () => {
      const reply = await call('get_my_partner');
      assert.equal(reply.data.partnerId, 'bob');
      const request = await call('confirm_divorce', { confirm: false });
      assert.equal(request.data.success, false);
      assert.ok(marriage.findMarriageByUser('alice'));
    });
    await t.test('本题按出题时的难度结算，新难度下题生效', async () => {
      const { submitAnswer } = await import('../lib/features/meme/service.js');
      const q = (await call('start_meme')).data;
      await call('set_meme_degree', { degree: '简单' });
      assert.equal(submitAnswer('group-1', 'bob', q.answerIndex)?.points, 3);
      assert.equal((await call('start_meme')).data.choices.length, 4);
      await app.dispatch(event('结束'));
    });
    await t.test('普通消息和无关数字不产生回复', async () => {
      for (const text of ['123', '别的插件 123', '普通消息']) {
        const r = await app.dispatch(event(text));
        assert.ok(!r.reasons.includes('filtered'));
        assert.deepEqual(r.errors, []);
        assert.equal(r.messages.length, 0);
      }
    });
    await t.test('同名配置按分组更新，Expose 不回显密钥', async () => {
      const originalTheme = cfg.getConfig('theme').model;
      await call('update_setting', { parent: 'ai', key: 'model', value: 'test-model' });
      assert.equal(cfg.getConfig('ai').model, 'test-model');
      assert.equal(cfg.getConfig('theme').model, originalTheme);
      const changed = await call('update_setting', { key: 'api_key', value: 'test-only-secret' });
      assert.ok(!changed.text.includes('test-only-secret'));
      assert.equal(cfg.getConfig('ai').api_key, 'test-only-secret');
      assert.ok(!JSON.stringify(cfg.description).includes('test-only-secret'));
    });
    await t.test('管理 API 读写旧配置，拒绝未声明的配置路径', async () => {
      const { default: Koa } = await import('koa');
      const { default: router } = await import('../lib/api-router.js');
      const server = new Koa().use(router.routes()).listen(0, '127.0.0.1');
      await new Promise((resolve) => server.once('listening', resolve));
      try {
        const url = 'http://127.0.0.1:' + server.address().port + '/api/config';
        const post = (body) =>
          fetch(url + '/set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          });
        const marker = 'isolated-test-value';
        cfg.setConfig(marker, ['api_key'], 'ai');
        const { data } = await (await fetch(url)).json();
        assert.ok(!JSON.stringify(data).includes(marker), '配置接口返回了已保存的密钥');
        const ai = data.find((item) => item.key === 'ai');
        const saved = await post(ai);
        assert.equal(saved.status, 200);
        assert.ok(!(await saved.text()).includes(marker));
        assert.equal(cfg.getConfig('ai').api_key, marker);

        const theme = data.find((item) => item.key === 'theme');
        theme.value.find((item) => item.prop === 'width').value = '575px';
        assert.equal((await post(theme)).status, 200);
        assert.equal(cfg.getConfig('theme').width, '575px');
        assert.match(await readFile(root + '/config/theme.yaml', 'utf8'), /legacyOption: keep/);
        assert.equal((await post({ key: '../unlisted', value: [] })).status, 400);
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });
    await t.test('跨日抽签保留最近七条历史', async () => {
      const { todayLuck } = await import('../lib/features/luck/service.js');
      for (let day = 0; day < 9; day++) {
        luck.resetAllTested();
        todayLuck('bob');
      }
      assert.equal(luck.getUser('bob').list.length, 7);
    });
    if (process.env.CHEESE_RENDER_TEST === '1')
      await t.test('JSXP 真实渲染帮助卡片和聊天运势', async () => {
        const { Pictures } = await import('../lib/infrastructure/render/index.js');
        const { default: sharp } = await import('sharp');
        const image = await Pictures('help', {
          data: { title: '奶酪帮助', desc: 'Cheese Menu', list: cfg.getConfig('help').default },
        });
        const meta = await sharp(image).metadata();
        assert.ok(meta.width >= 500 && meta.height > 100);
        console.log('help', meta.width, meta.height, image.length);
        const result = await app.dispatch(event('今日运势'));
        assert.deepEqual(result.errors, []);
        assert.ok(result.messages.length);
        assert.equal(luck.getUser('alice').isTested, true);
      });
    await t.test('同进程卸载后再次挂载，恢复三库与配置', async () => {
      await call('start_meme');
      await app.unmount('alemonjs-cheese');
      assert.equal(luck.db.open, false);
      await app.mount(plugin, {}, 'alemonjs-cheese');
      assert.equal(luck.getUser('old').debris, 42);
      assert.equal(meme.getPlayer('old-group', 'old').score, 51);
      assert.equal(marriage.findMarriageByUser('old').favor, 42.5);
      assert.ok(Object.keys(cfg.watcher).length);
      const idle = await app.dispatch(event('1'));
      assert.equal(idle.messages.length, 0);
      assert.equal(cfg.getConfig('ai').api_key, 'isolated-test-value');
      assert.equal((await call('get_my_partner')).data.partnerId, 'bob');
      assert.equal((await call('start_meme')).data.choices.length, 4);
    });
  } finally {
    await app.dispose();

    getConfig().dispose();
    for (const db of [luck.db, meme.db, marriageStore.db]) assert.equal(db.open, false);
    process.chdir(original);
    await rm(dir, { recursive: true, force: true });
  }
});
