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
  const files = 'custom-files/alemonjs-cheese';
  await mkdir(root + '/config', { recursive: true });
  await writeFile(root + '/config/theme.yaml', 'model: dark\nlegacyOption: keep\n');
  await writeFile(root + '/maskDB.json', '[{"legacy":true}]');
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
    // 真实出图包含浏览器冷启动和插件重挂后的首张题卡。
    timeoutMs: process.env.CHEESE_RENDER_TEST === '1' ? 20000 : 5000,
    config: {
      db: { filesDir: 'custom-files' },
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
    await t.test('FileStore 按宿主目录导入旧配置和索引，保留原件并串行保存修改', async () => {
      assert.equal(await readFile(files + '/maskDB.json', 'utf8'), '[{"legacy":true}]');
      await Promise.all([cfg.setConfig('a', ['legacyA'], 'theme'), cfg.setConfig('b', ['legacyB'], 'theme')]);
      const text = await readFile(files + '/config/theme.yaml', 'utf8');
      assert.match(text, /legacyA: a/);
      assert.match(text, /legacyB: b/);
      assert.equal(await readFile(root + '/config/theme.yaml', 'utf8'), 'model: dark\nlegacyOption: keep\n');
    });
    await t.test('文件监听跟随 FileStore 目录，手工修改后保留注释', async () => {
      const path = files + '/config/theme.yaml';
      const text = await readFile(path, 'utf8');
      await writeFile(path, '# 保留注释\n' + text + 'manualEdit: on-disk\n');
      for (let i = 0; i < 100 && cfg.getConfig('theme').manualEdit !== 'on-disk'; i++)
        await new Promise((resolve) => setTimeout(resolve, 30));
      assert.equal(cfg.getConfig('theme').manualEdit, 'on-disk');
      await cfg.setConfig('after', ['manualEdit'], 'theme');
      assert.match(await readFile(path, 'utf8'), /# 保留注释/);
    });
    await t.test('异步保存时保留外部修改，失败不污染缓存或阻塞后续保存', async (t) => {
      const { storage } = await import('../lib/infrastructure/storage/files.js');
      const { readdir } = await import('node:fs/promises');
      const store = storage().store;
      const path = files + '/config/theme.yaml';
      const before = await readFile(path, 'utf8');
      const write = store.writeFile.bind(store);
      t.mock.method(
        store,
        'writeFile',
        async (target, data) => {
          await write(target, data);
          if (target.startsWith('config/theme.yaml.')) await writeFile(path, before + 'external: keep\n');
        },
        { times: 1 }
      );
      await assert.rejects(cfg.setConfig('lost', ['manualEdit'], 'theme'), /已被修改/);
      assert.equal(cfg.getConfig('theme').manualEdit, 'after');
      t.mock.method(
        store,
        'rename',
        async () => {
          throw Error('模拟写入失败');
        },
        { times: 1 }
      );
      await assert.rejects(cfg.setConfig('lost', ['manualEdit'], 'theme'), /模拟写入失败/);
      assert.equal(cfg.getConfig('theme').manualEdit, 'after');
      assert.equal(await readFile(path, 'utf8'), before + 'external: keep\n');
      assert.ok(!(await readdir(files + '/config')).some((name) => name.endsWith('.tmp')));
      await cfg.setConfig('recovered', ['manualEdit'], 'theme');
      assert.equal(cfg.getConfig('theme').external, 'keep');
      assert.equal(cfg.getConfig('theme').manualEdit, 'recovered');
    });
    await t.test('热更新和保存沿用旧版开关映射并补齐省略字段', async () => {
      const path = files + '/config/meme.yaml';
      const saved = cfg.getConfig('meme');
      try {
        await writeFile(path, 'merge_img: true\npartial: true\n');
        for (let i = 0; i < 100 && !cfg.getConfig('meme').partial; i++)
          await new Promise((resolve) => setTimeout(resolve, 30));
        assert.equal(cfg.getConfig('meme').partial, true);
        assert.equal(cfg.getConfig('meme').merge_result, true);
        assert.equal(cfg.getConfig('meme').timeout, 20);
        await cfg.setConfig(false, ['merge_img'], 'meme');
        assert.equal(cfg.getConfig('meme').merge_result, true);
        assert.equal(cfg.getConfig('meme').interval, 10);
      } finally {
        await writeFile(path, '{}\n');
        await cfg.setYamlAll('meme', saved);
      }
    });
    await t.test('自定义帮助图能读取原路径，新版同名文件优先', async () => {
      const { storage, helpLogo } = await import('../lib/infrastructure/storage/files.js');
      await writeFile(root + '/logo.png', 'legacy');
      assert.equal(await helpLogo('./logo.png'), join(process.cwd(), root, 'logo.png'));
      await storage().store.writeFile('logo.png', 'current');
      assert.equal(await helpLogo('logo.png'), join(process.cwd(), files, 'logo.png'));
      assert.equal(await readFile(root + '/logo.png', 'utf8'), 'legacy');
      await assert.rejects(helpLogo('../logo.png'));
    });
    await t.test('FileStore 读写、旧缓存兼容、下载去重及清理边界', async (t) => {
      const { createFileStore } = await import('@alemonjs/db');
      const { hash } = await import('../lib/infrastructure/materials/index.js');
      const { downloadImage, cacheSize, trimCache } =
        await import('../lib/infrastructure/materials/cache.js');
      const store = app.run(() => createFileStore('alemonjs-cheese'));
      const old = root + '/cache/images';
      await mkdir(old, { recursive: true });
      const url = 'https://example.invalid/cheese.png';
      const name = hash(url) + '.img';
      await writeFile(old + '/' + name, 'old');
      await writeFile(old + '/keep.txt', 'keep');
      const { symlink } = await import('node:fs/promises');
      await symlink('keep.txt', old + '/' + hash('link') + '.img');
      let downloads = 0;
      const pending = Promise.withResolvers();
      const started = Promise.withResolvers();
      t.mock.method(globalThis, 'fetch', async (input) => {
        downloads++;
        if (input.endsWith('slow')) {
          started.resolve();
          await pending.promise;
        }
        return new Response('fresh', { headers: { 'content-type': 'image/png' } });
      });
      assert.equal((await downloadImage(url)).toString(), 'old');
      assert.equal(downloads, 0);
      const then = new Date(Date.now() - 90000000);
      const { utimes } = await import('node:fs/promises');
      await utimes(old + '/' + name, then, then);
      await Promise.all([downloadImage(url), downloadImage(url)]);
      assert.equal(await store.readFile('cache/remote/' + name, 'utf8'), 'fresh');
      assert.equal((await downloadImage(url)).toString(), 'fresh');
      assert.equal(downloads, 1);
      assert.equal(await cacheSize(), 5);
      const { truncate } = await import('node:fs/promises');
      for (let i = 0; i < 8; i++) {
        const path = old + '/' + hash('old' + i) + '.img';
        await writeFile(path, '');
        await truncate(path, 8 * 1024 * 1024);
        const time = new Date(Date.now() - 60000 - i * 1000);
        await utimes(path, time, time);
      }
      await trimCache();
      assert.equal(await cacheSize(), 7 * 8 * 1024 * 1024 + 5);
      assert.equal(await store.exists('cache/remote/' + name), true);
      await assert.rejects(readFile(old + '/' + hash('old7') + '.img'), { code: 'ENOENT' });
      await store.writeFile('cache/remote/keep.txt', 'keep');
      const slow = downloadImage(url + 'slow');
      await started.promise;
      await trimCache(true);
      pending.resolve();
      await slow;
      assert.equal(await cacheSize(), 0);
      assert.equal(await readFile(old + '/keep.txt', 'utf8'), 'keep');
      assert.equal(await store.readFile('cache/remote/keep.txt', 'utf8'), 'keep');
    });
    await t.test('旧版三库与 YAML 升级后仍可读写', () => {
      assert.equal(cfg.getConfig('theme').model, 'dark');
      assert.equal(cfg.getConfig('theme').legacyOption, 'keep');
      for (const group of cfg.getConfig('help').default)
        for (const item of group.list) assert.match(item.label, /^\/[^/]/);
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
      const result = await app.dispatch(event('/结束'));
      assert.deepEqual(result.errors, []);
      assert.equal(meme.getGroup('group-1').status, 'idle');
    });
    await t.test('跨入口抢答只结算一次，困难模式得三分', async () => {
      const { submitAnswer } = await import('../lib/features/meme/service.js');
      const q = (await call('start_meme')).data;
      assert.equal(submitAnswer('group-1', 'alice', q.answerIndex).score, 3);
      assert.equal(submitAnswer('group-1', 'bob', q.answerIndex), null);
      assert.equal(meme.getPlayer('group-1', 'alice').score, 3);
      await app.dispatch(event('/结束'));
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
      assert.equal(rankPage([], 'alice', 1).data.currentPage, 1);
      assert.equal(page.currentPage, 2);
      assert.equal(page.currentUserId, 0);
      assert.equal(page.myRank, 26);
      const first = rankPage([{ playerId: 'a' }, { playerId: 'b' }], 'b', 1, 1).data;
      assert.equal(first.currentUserId, -1);
      assert.equal(first.myRank, 2);
      assert.equal(first.mine.playerId, 'b');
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
      await app.dispatch(event('/结束'));
    });
    await t.test('超时回调保留出题难度，下一题才使用新难度', async (t) => {
      const { startQuestion, setDifficulty, questionPoints, qsDegree, clearTimers } =
        await import('../lib/features/meme/service.js');
      const guild = 'timeout-test';
      t.mock.timers.enable({ apis: ['setTimeout'] });
      setDifficulty(guild, '困难');
      let notice;
      const { group } = await startQuestion(guild, (degree) => {
        notice = [qsDegree(degree), questionPoints(degree)];
      });
      setDifficulty(guild, '简单');
      const loading = startQuestion(guild);
      t.mock.timers.tick(group.cd * 1000);
      assert.deepEqual(notice, ['困难', 3]);
      assert.equal((await loading).mixedAns.length, 4);
      clearTimers(guild);
    });
    await t.test('普通消息和无关数字不产生回复', async () => {
      for (const text of ['123', '别的插件 123', '普通消息', '第2页', '#看图识梗', '看图识梗', '请看奶酪设置']) {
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
        await cfg.setConfig(marker, ['api_key'], 'ai');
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
        assert.match(await readFile(files + '/config/theme.yaml', 'utf8'), /legacyOption: keep/);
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
    await t.test('卡片投递按平台降级，拒收回退、未知回执不重发、过期取消', async () => {
      const { deliverCard } = await import('../lib/infrastructure/platform/cardReply.js');
      const { inspectMessage } = await import('alemonjs/testing');
      const sent = [];
      const buttons = [
        [
          ['历史运势', '历史运势'],
          ['逆天改命', '逆天改命', 'input'],
        ],
      ];
      const card = { image: Buffer.from('image'), fallback: '运势文本', buttons };
      const ok = { code: ResultCode.Ok };
      const rejected = { code: -1, media: { stage: 'prepare' } };
      async function run(qq, overrides, ...receipts) {
        sent.length = 0;
        await deliverCard({ ...card, ...overrides }, 'alice', qq, async (format) => {
          sent.push(format.value);
          return [receipts.shift() ?? ok];
        });
      }
      await run(true, {}, rejected);
      assert.equal(sent.length, 2);
      const group = sent[1].find((n) => n.type === 'BT.group');
      assert.deepEqual(
        group.value[0].value.map((b) => b.options.autoEnter),
        [true, false]
      );
      assert.match(inspectMessage(sent[1]).text, /运势文本/);
      await run(true, { caption: '题目说明' });
      assert.equal(sent.length, 1);
      assert.deepEqual(
        sent[0].map((n) => n.type),
        ['Image', 'Text', 'BT.group']
      );
      await run(
        true,
        {},
        {
          code: -1,
          media: { stage: 'send', reason: 'MESSAGE_COMBINATION_UNSUPPORTED', rejectedBeforeDelivery: true },
        }
      );
      assert.equal(sent.length, 2);
      assert.ok(sent[1].some((n) => n.type === 'Image'));
      assert.match(inspectMessage(sent[1]).text, /历史运势/);
      await run(true, {}, rejected, rejected);
      assert.equal(sent.length, 3);
      assert.match(inspectMessage(sent[2]).text, /历史运势/);
      await run(false, {
        buttons: [
          [
            ['识梗', '/奶酪安装素材 识梗'],
            ['运势', '/奶酪安装素材 运势'],
          ],
        ],
      });
      assert.match(inspectMessage(sent[0]).text, /安装素材 识梗\n\/奶酪安装素材 运势/);
      await run(true, {}, { code: -1, message: 'timeout' });
      assert.equal(sent.length, 1);
      await run(true, { current: () => false });
      assert.equal(sent.length, 0);
      await run(true, { current: () => sent.length === 0 });
      assert.equal(sent.length, 1);
      await run(false, {
        image: async () => {
          throw new Error('模拟渲染失败');
        },
      });
      assert.equal(sent.length, 1);
      assert.match(inspectMessage(sent[0]).text, /运势文本[\s\S]*历史运势/);
    });
    await t.test('QQ 群聊和私聊适配器在同一个富媒体请求中提交图片、说明和键盘', async () => {
      const { deliverCard } = await import('../lib/infrastructure/platform/cardReply.js');
      const adapter = await import(new URL('./sends.js', import.meta.resolve('@alemonjs/qq-bot')).href);
      const image = await readFile(new URL('../public/cheese.png', import.meta.url));
      for (const route of [adapter.GROUP_AT_MESSAGE_CREATE, adapter.C2C_MESSAGE_CREATE]) {
        const bodies = [];
        const upload = async () => ({ file_info: 'mock-image' });
        const post = async (_, body) => {
          bodies.push(body);
          return { id: 'mock-message' };
        };
        const client = {
          postRichMediaByGroup: upload,
          postRichMediaByUser: upload,
          groupOpenMessages: post,
          usersOpenMessages: post,
        };
        const e = { UserId: 'alice', ChannelId: 'group-1', MessageId: 'source' };
        await deliverCard(
          {
            image,
            caption: '限时 20 秒\n\n【0】题目选项\n【1】其他选项',
            fallback: '回退',
            buttons: [
              [
                ['0', '/奶酪答题 0 @abc'],
                ['结束', '/奶酪结束 @abc'],
              ],
            ],
          },
          'alice',
          true,
          (format) => route(client, e, format.value, { replyId: e.MessageId })
        );
        assert.equal(bodies.length, 1);
        const [body] = bodies;
        assert.equal(body.msg_type, 7);
        assert.equal(body.msg_id, 'source');
        assert.equal(body.media.file_info, 'mock-image');
        assert.match(body.content, /限时 20 秒\n\n【0】题目选项\n【1】其他选项/);
        assert.deepEqual(
          body.keyboard.content.rows[0].buttons.map((b) => b.action.data),
          ['/奶酪答题 0 @abc', '/奶酪结束 @abc']
        );
      }
    });
    let auditedMessages = 0,
      auditedCommands = 0;
    async function reply(text, overrides = {}) {
      const result = await app.dispatch(Object.assign(event(text), overrides));
      assert.deepEqual(result.errors, []);
      const commands = result.messages.flatMap((m) => m.commands);
      for (const command of commands) assert.match(command, /^\/(?![\/#])[^\s]/, text);
      const types = result.messages.flatMap((m) => m.nodes.map((n) => n.type));
      for (const message of result.messages) {
        const groups = message.nodes.filter((n) => n.type === 'BT.group');
        assert.equal(groups.length, 1, text + ' 应在同一条回复中附上一个键盘');
        assert.ok(message.commands.length > 0, text + ' 缺少快捷指令');
        assert.equal(new Set(message.commands).size, message.commands.length, text + ' 快捷指令重复');
        const rows = groups[0].value;
        assert.ok(
          rows.length <= 5 && rows.every((row) => row.value.length > 0 && row.value.length <= 5),
          text + ' 键盘行列数异常'
        );
        auditedMessages++;
        auditedCommands += message.commands.length;
      }
      return { commands, types, text: result.messages.map((m) => m.text).join('') };
    }
    await t.test('跨天改命拒绝使用昨日五星或七星，不扣碎片、不修改记录', async () => {
      const { fortuneList } = await import('../lib/features/luck/rules.js');
      const id = 'reroll-test';
      luck.ensureUser(id);
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      for (const stars of [5, 7]) {
        luck.replaceLastHistory(id, fortuneList.find((sign) => sign.stars === stars).id, yesterday.getTime());
        luck.saveUser({ ...luck.getUser(id), debris: 12, isTested: true });
        luck.resetAllTested();
        for (const tested of [false, true]) {
          if (tested) luck.saveUser({ ...luck.getUser(id), isTested: true });
          const before = luck.getUser(id);
          const denied = await reply('/逆天改命', { UserId: id });
          assert.match(denied.text, /还没看今天|先.*今日运势/);
          assert.ok(denied.commands.includes('/今日运势'));
          assert.deepEqual(luck.getUser(id), before);
        }
      }
      await reply('/今日运势', { UserId: id });
      assert.equal(luck.getUser(id).list.length, 2);
    });
    await t.test('混合模式按平台、机器人、群和用户隔离', async () => {
      const { BrowserManager } = await import('jsxp');
      const render = BrowserManager.prototype.render;
      const enabled = cfg.getConfig('composite_img').enabled === true;
      await cfg.setConfig(true, ['enabled'], 'composite_img');
      const a = { UserId: 'mode-a', GuildId: 'mode-group' };
      const others = [
        { ...a, UserId: 'mode-b' },
        { ...a, GuildId: 'other-group' },
        { ...a, BotId: 'other-bot' },
        { ...a, Platform: 'other-platform' },
      ];
      try {
        BrowserManager.prototype.render = async () => {
          throw Error('模拟模式卡片降级');
        };
        await reply('/混合模式2', a);
        for (const other of others.slice(0, 3)) {
          await reply('/混合模式7', other);
          assert.match((await reply('/混合模式第2页', other)).text, /当前 7 · 颜色减淡/);
          assert.match((await reply('/混合模式', a)).text, /当前 2 · 正片叠底/);
        }
        await app.dispatch(Object.assign(event('/混合模式7'), others[3]));
        assert.match((await reply('/混合模式', a)).text, /当前 2 · 正片叠底/);
      } finally {
        BrowserManager.prototype.render = render;
        await cfg.setConfig(enabled, ['enabled'], 'composite_img');
      }
    });
    await t.test('手输预览和合成指令不能读取其他群或用户的最近搜索', async () => {
      const enabled = cfg.getConfig('composite_img').enabled === true;
      await cfg.setConfig(true, ['enabled'], 'composite_img');
      const original = globalThis.fetch;
      const image = await readFile(new URL('../public/apps/geng/question/0.png', import.meta.url));
      const a = { UserId: 'search-a', GuildId: 'search-room' };
      try {
        globalThis.fetch = async (url) =>
          String(url).startsWith('https://api.soutushenqi.com/')
            ? Response.json({
                code: 200,
                data: [
                  {
                    largeUrl: 'data:image/png;base64,' + image.toString('base64'),
                    tagList: 'test',
                    detailInfo: 'test',
                  },
                ],
              })
            : new Response(image, { headers: { 'content-type': 'image/png' } });
        const list = await reply('/搜索图片 星星', a);
        assert.ok((await reply('/获取图片0', a)).types.includes('Image'));
        for (const other of [
          { ...a, UserId: 'search-b' },
          { ...a, GuildId: 'other-room' },
          { ...a, BotId: 'another-bot' },
        ]) {
          assert.match((await reply(list.commands[0], other)).text, /已更新/);
          for (const command of ['/获取图片0', '/合成头像0']) {
            const denied = await reply(command, other);
            assert.match(denied.text, /请先发送/);
            assert.ok(!denied.types.includes('Image'));
          }
        }
      } finally {
        globalThis.fetch = original;
        await cfg.setConfig(enabled, ['enabled'], 'composite_img');
      }
    });
    await t.test('旧取消按钮不会取消新操作，手动取消仍可用', async () => {
      const old = await reply('/奶酪卸载素材 识梗');
      const current = await reply('/奶酪清理缓存');
      assert.match((await reply(old.commands[1])).text, /失效/);
      assert.match((await reply(current.commands[0])).text, /已清理/);
    });
    await t.test('升级前无编号取消按钮不能直接取消新请求，二次取消也绑定原操作', async () => {
      const current = await reply('/奶酪清理缓存');
      const legacy = await reply('/奶酪取消素材操作');
      assert.match((await reply(current.commands[0])).text, /已清理/);
      assert.match(legacy.text, /清理缓存/);
      assert.equal(legacy.commands[0], current.commands[1]);
      const newer = await reply('/奶酪清理缓存');
      assert.match((await reply(legacy.commands[0])).text, /失效/);
      assert.match((await reply(newer.commands[0])).text, /已清理/);
    });
    await t.test('手动取消先核对待办，仅限原会话', async () => {
      assert.match((await reply('/奶酪取消素材操作')).text, /没有待取消/);
      const manual = await reply('/奶酪卸载素材 运势');
      assert.match((await reply('/奶酪取消素材操作', { GuildId: 'another-room' })).text, /没有待取消/);
      const prompt = await reply('/奶酪取消素材操作');
      assert.match(prompt.text, /卸载素材 运势/);
      assert.equal(prompt.commands[0], manual.commands[1]);
      assert.match((await reply(prompt.commands[0])).text, /已取消/);
      assert.match((await reply(manual.commands[0])).text, /失效/);
      assert.match((await reply(manual.commands[1])).text, /失效/);
    });
    await t.test('素材管理校验主人，清理和卸载使用一次性确认，取消不生效', async () => {
      const guest = event('/奶酪安装素材 全部');
      guest.IsMaster = false;
      guest.UserId = 'guest';
      const denied = await app.dispatch(guest);
      assert.match(denied.messages.map((m) => m.text).join(''), /仅机器人主人/);
      const ask = await reply('/奶酪卸载素材 识梗');
      assert.match(ask.text, /识梗」？\n旧版原图.*\n\n请在 60 秒/);
      assert.match(ask.commands[0], /^\/奶酪确认素材操作 /);
      await reply(ask.commands[1]);
      assert.match((await reply(ask.commands[0])).text, /失效/);
      const clean = await reply('/奶酪清理缓存');
      assert.match((await reply(clean.commands[0])).text, /已清理/);
      assert.match((await reply(clean.commands[0])).text, /失效/);
    });
    await t.test('内置题图由构建产物提供，不依赖旧版 public 目录', async () => {
      const { pluginInfo } = await import('../lib/package.js');
      const { resolveMaterial, verifyBytes, base } = await import('../lib/infrastructure/materials/index.js');
      const previous = pluginInfo.PUBLIC_PATH;
      try {
        pluginInfo.PUBLIC_PATH = join(dir, 'no-legacy-assets');
        for (let i = 0; i < 24; i++) {
          const name = i + '.png';
          const result = await resolveMaterial('meme', name);
          verifyBytes('meme', name, result.bytes, base.meme);
        }
      } finally {
        pluginInfo.PUBLIC_PATH = previous;
      }
    });
    await t.test('异步加载同群题图时只有最后一轮生效，结束可取消加载', async () => {
      const { startQuestion, currentRound, clearTimers } = await import('../lib/features/meme/service.js');
      const id = 'loading-round';
      const [first, last] = await Promise.allSettled([startQuestion(id), startQuestion(id)]);
      assert.equal(first.status, 'rejected');
      assert.equal(last.status, 'fulfilled');
      assert.equal(currentRound(id), last.value.round);
      const cancelled = startQuestion(id);
      clearTimers(id);
      await assert.rejects(cancelled, /题目已更新/);
      assert.equal(currentRound(id), undefined);
    });
    await t.test('首次加载题图时聊天指令可以取消，不会在结束后开题', async (t) => {
      const { storage } = await import('../lib/infrastructure/storage/files.js');
      const { startQuestion, currentRound } = await import('../lib/features/meme/service.js');
      const store = storage().store;
      const exists = store.exists.bind(store);
      const gate = Promise.withResolvers();
      t.mock.method(
        store,
        'exists',
        async (path) => {
          await gate.promise;
          return exists(path);
        },
        { times: 1 }
      );
      const pending = startQuestion('group-1');
      try {
        assert.match((await reply('/结束')).text, /已结束本次竞答/);
      } finally {
        gate.resolve();
        await assert.rejects(pending, /题目已更新/);
      }
      assert.equal(currentRound('group-1'), undefined);
    });
    await t.test('生成二维码和复制图片只读写 FileStore 相对路径', async () => {
      const { getQRCode } = await import('../lib/shared/utils/qrcode.js');
      const { requestBuffer } = await import('../lib/shared/utils/index.js');
      const { compressImage } = await import('../lib/infrastructure/render/imageProcessor.js');
      const url = await getQRCode('cheese', 'examples/qr.png');
      const png = await requestBuffer('examples/qr.png');
      assert.equal(url, 'data:image/png;base64,' + png.toString('base64'));
      await compressImage('examples/qr.png', 'examples/copy.png');
      assert.ok((await requestBuffer('examples/copy.png')).length);
      await assert.rejects(requestBuffer('../outside'));
    });
    await t.test('素材包保留旧版路径、拒绝错包和篡改，缺图不创建新轮次', async () => {
      const { base, resolveMaterial, parseManifest, verifyBytes, status } =
        await import('../lib/infrastructure/materials/index.js');
      const { pluginInfo } = await import('../lib/package.js');
      const { startQuestion, currentRound } = await import('../lib/features/meme/service.js');
      assert.ok((await status('meme')).count >= 24);
      assert.ok((await resolveMaterial('meme', '0.png')).path.endsWith('0.png'));
      assert.equal(await resolveMaterial('meme', '../foo'), undefined);
      assert.throws(() => parseManifest('luck', JSON.stringify(base.meme)));
      assert.throws(() => verifyBytes('meme', '0.png', Buffer.from('bad'), base.meme));
      const { builtin } = await import('../lib/infrastructure/materials/builtin.js');
      const saved = new Map(builtin);
      const path = pluginInfo.PUBLIC_PATH;
      try {
        builtin.clear();
        pluginInfo.PUBLIC_PATH = dir;
        await assert.rejects(() => startQuestion('empty'), /暂无可用题图/);
        assert.equal(currentRound('empty'), undefined);
        assert.equal(await resolveMaterial('luck', '冰雾花.gif'), undefined);
      } finally {
        pluginInfo.PUBLIC_PATH = path;
        for (const [n, data] of saved) builtin.set(n, data);
      }
    });
    await t.test('离线安装、同包互斥、损坏修复、保护额外文件及卸载回退', async (t) => {
      const { base, resolveMaterial, legacy, installed, root, oldRoot, invalidate } =
        await import('../lib/infrastructure/materials/index.js');
      const { manage } = await import('../lib/infrastructure/materials/installer.js');
      const { copyFile, unlink } = await import('node:fs/promises');
      const { constants } = await import('node:fs');
      const original = base.meme;
      const name = '0.png';
      const source = join(legacy('meme'), name);
      assert.equal(root, join(process.cwd(), files, 'materials'));
      const bundle = join(oldRoot, 'bundles', 'meme');
      const dest = installed('meme');
      const file = join(dest, 'files', name);
      // 只用一张真实原图，整个测试目录与宿主隔离。
      try {
        base.meme = { ...original, files: { [name]: original.files[name] } };
        await mkdir(join(bundle, 'files'), { recursive: true });
        await copyFile(
          source,
          join(bundle, 'files', name),
          constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL
        );
        await writeFile(join(bundle, 'materials.json'), JSON.stringify(base.meme));
        const installing = manage('meme', '安装');
        assert.match(await manage('meme', '卸载'), /正在处理/);
        assert.match(await installing, /成功/);
        assert.equal((await resolveMaterial('meme', name)).path, file);
        await writeFile(file, 'damaged');
        assert.equal((await resolveMaterial('meme', name)).path, source);
        await assert.rejects(manage('meme', '检查'), /损坏/);
        assert.match(await manage('meme', '修复'), /成功/);
        const repaired = (await resolveMaterial('meme', name)).path;
        await t.test('更新包校验失败时保留当前版本', async (t) => {
          const { default: http } = await import('isomorphic-git/http/node');
          t.mock.method(http, 'request', async () => {
            throw Error('offline');
          });
          t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
          const manifestPath = join(bundle, 'materials.json');
          const before = await readFile(join(dest, 'materials.json'), 'utf8');
          try {
            await writeFile(manifestPath, '{}');
            await assert.rejects(manage('meme', '更新'), /离线包/);
            assert.equal(await readFile(join(dest, 'materials.json'), 'utf8'), before);
            assert.equal((await resolveMaterial('meme', name)).path, repaired);
          } finally {
            await writeFile(manifestPath, JSON.stringify(base.meme));
          }
        });
        assert.equal((await readFile(source)).equals(await readFile(repaired)), true);
        if (process.env.CHEESE_RENDER_TEST === '1') {
          const installedCard = await reply('/奶酪安装素材 识梗');
          assert.match(installedCard.text, /无需重复安装/);
          assert.doesNotMatch(installedCard.text, /已安装| v\d/);
          const fetchBefore = globalThis.fetch;
          try {
            globalThis.fetch = async () => ({ ok: true, text: async () => JSON.stringify(base.meme) });
            const same = await reply('/奶酪更新素材 识梗');
            assert.match(same.text, /无需更新/);
            assert.doesNotMatch(same.text, / v\d|已是/);
          } finally {
            globalThis.fetch = fetchBefore;
          }
          await unlink(repaired);
          const incomplete = await reply('/奶酪素材');
          assert.ok(incomplete.commands.includes('/奶酪修复素材 识梗'));
          assert.ok(!incomplete.commands.includes('/奶酪更新素材'));
          await writeFile(join(dest, 'materials.json'), '{');
          const broken = await reply('/奶酪素材');
          assert.ok(
            broken.commands.includes('/奶酪卸载素材 识梗') && broken.commands.includes('/奶酪修复素材 识梗')
          );
          assert.ok(!broken.commands.includes('/奶酪安装素材 识梗'));
          assert.match(await manage('meme', '修复'), /成功/);
        }
        const extra = join(dest, 'other.txt');
        await writeFile(extra, 'keep');
        await assert.rejects(manage('meme', '卸载'), /额外/);
        assert.equal(await readFile(extra, 'utf8'), 'keep');
        await unlink(extra);
        const { rename } = await import('node:fs/promises');
        const oldPack = join(oldRoot, 'meme');
        await rename(dest, oldPack);
        invalidate('meme');
        assert.ok((await resolveMaterial('meme', name)).path.startsWith(oldPack + '/'));
        const oldPicture = (await resolveMaterial('meme', name)).path;
        await t.test('迁移发布清单失败仍可读取旧素材包', async (t) => {
          const { storage } = await import('../lib/infrastructure/storage/files.js');
          const { default: http } = await import('isomorphic-git/http/node');
          t.mock.method(http, 'request', async () => {
            throw Error('offline');
          });
          const store = storage().store;
          const rename = store.rename.bind(store);
          t.mock.method(store, 'rename', async (from, to) => {
            if (to === 'materials/meme/materials.json') throw Error('模拟发布失败');
            return rename(from, to);
          });
          await writeFile(oldPicture, 'damaged');
          try {
            await assert.rejects(manage('meme', '修复'), /模拟发布失败/);
          } finally {
            await writeFile(oldPicture, await readFile(source));
          }
          assert.equal((await resolveMaterial('meme', name)).path, oldPicture);
        });
        await t.test('迁移中断留下部分题图，仍优先读旧包且可继续修复', async () => {
          await writeFile(join(dest, '.cheese'), 'meme');
          await writeFile(file, 'partial');
          assert.equal((await resolveMaterial('meme', name)).path, oldPicture);
          await writeFile(oldPicture, 'damaged');
          assert.match(await manage('meme', '修复'), /成功/);
        });
        assert.equal((await resolveMaterial('meme', name)).path, file);
        assert.equal(await readFile(oldPicture, 'utf8'), 'damaged');
        await manage('meme', '卸载');
        assert.equal((await resolveMaterial('meme', name)).path, source);
      } finally {
        base.meme = original;
        invalidate('meme');
        await rm(bundle, { recursive: true, force: true });
      }
    });
    await t.test('成员服务未就绪时保留可用入口，不向聊天输出内部异常', async () => {
      for (const cmd of ['/运势财富榜', '/亲密排行']) {
        const r = await reply(cmd);
        assert.match(r.text, /群成员服务暂不可用/);
        assert.ok(r.commands.includes('/奶酪帮助'));
      }
    });
    await t.test('强娶、强嫁及抢群友必须等待成员查询，旧别名和确认按钮可用', async () => {
      const { getGlobalNs } = await import('alemonjs-shared-store');
      const ns = getGlobalNs();
      const original = ns.getGlobalEventStore;
      ns.getGlobalEventStore = () => ({
        getGroup: async () => ({ members: {} }),
        findMember: async () => null,
      });
      try {
        for (const text of ['/强娶', '/强嫁', '/抢群友']) {
          const ev = event(text);
          ev.MessageMentions = [{ IsBot: false, UserId: 'missing-person' }];
          const r = await app.dispatch(ev);
          assert.deepEqual(r.errors, []);
          assert.match(r.messages.map((m) => m.text).join(''), /对方未使用本机器人/);
          assert.equal(marriage.findMarriageByUser('missing-person') == null, true);
        }
        const agreement = await reply('/闹离婚');
        assert.ok(agreement.commands.includes('/确认离婚'));
        assert.doesNotMatch(agreement.text, /undefined/);
        if (process.env.CHEESE_RENDER_TEST === '1') assert.ok(agreement.types.includes('Image'));
        if (agreement.types.includes('Image')) assert.doesNotMatch(agreement.text, /甲方|当前亲密值/);
        else assert.match(agreement.text, /甲方：alice\n乙方：bob\n当前亲密值/);
        const favor = await reply('/老公亲亲');
        if (process.env.CHEESE_RENDER_TEST === '1') assert.ok(favor.types.includes('Image'));
        assert.match(favor.text, /亲亲 · /);
        for (const action of ['亲亲', '做饭', '打你', '羞羞', '买买'])
          assert.ok(favor.commands.includes('/老公' + action));
        if (favor.types.includes('Image')) assert.doesNotMatch(favor.text, /亲密值变化|当前亲密值/);
        else assert.match(favor.text, /亲密值变化：.*\n当前亲密值/);
        const cooldown = await reply('/老公亲亲');
        assert.ok(cooldown.commands.includes('/我对象呢') && cooldown.commands.includes('/亲密排行'));
      } finally {
        ns.getGlobalEventStore = original;
      }
    });
    await t.test('原图模式按钮绑定轮次，过期答题和结束不影响当前题，兼容数字抢答', async () => {
      assert.equal(cfg.getConfig('meme').merge_img, true);
      assert.equal(cfg.getConfig('meme').merge_result, false);
      await cfg.setConfig(false, ['merge_img'], 'meme');
      await call('set_meme_degree', { degree: '地狱' });
      const first = await reply('/看图识梗');
      assert.ok(first.types.includes('Image'), first.types.join(','));
      const answers = first.commands.filter((c) => c.startsWith('/奶酪答题'));
      assert.equal(answers.length, 12);
      const stop = first.commands.find((c) => c.startsWith('/奶酪结束'));
      assert.ok(stop);
      const second = await reply('/看图识梗');
      for (const old of [answers[0], stop]) {
        const stale = await reply(old);
        assert.match(stale.text, /已更换/);
        assert.ok(stale.commands.includes('/懂王排行'));
        assert.equal(meme.getGroup('group-1').status, 'questioning');
      }
      const invalid = await reply('/999');
      assert.deepEqual(
        invalid.commands.filter((c) => c.startsWith('/奶酪答题')),
        second.commands.filter((c) => c.startsWith('/奶酪答题'))
      );
      const chosen = second.commands[meme.getGroup('group-1').ans];
      assert.match((await reply(chosen)).text, /答对.*\n当前积分：.*\n\d+ 秒后/);
      assert.equal(meme.getGroup('group-1').status, 'answered');
      assert.match((await reply(chosen)).text, /抢答/);
      await reply(second.commands.find((c) => c.startsWith('/奶酪结束')));
      assert.equal(meme.getGroup('group-1').status, 'idle');
      await reply('/看图识梗');
      assert.match((await reply(String(meme.getGroup('group-1').ans))).text, /答对/);
      await reply('/结束');
      for (const prefix of ['/']) {
        await reply(prefix + '看图识梗');
        assert.match((await reply(prefix + meme.getGroup('group-1').ans)).text, /答对/);
        await reply(prefix + '结束');
      }
      assert.equal(meme.getGroup('group-1').status, 'idle');
      await call('set_meme_degree', { degree: '简单' });
    });
    if (process.env.CHEESE_RENDER_TEST === '1')
      await t.test('JSXP 真实出图、分类和排行导航、头像素材翻页及合并题卡', async (t) => {
        const { toMarkdown } = await import('../lib/features/markdown/service.js');
        const html = await toMarkdown('图例\n```mermaid\ngraph TD; A-->B;\n```');
        assert.ok(html.includes('data:image/svg+xml;base64,'));
        const { Pictures } = await import('../lib/infrastructure/render/index.js');
        const { default: sharp } = await import('sharp');
        const { Component, BrowserManager } = await import('jsxp');
        const { createElement } = await import('react');
        const { default: History } = await import('../lib/features/luck/cards/luck_history.js');
        const { default: Question } = await import('../lib/features/meme/cards/meme_qs.js');
        const { fortuneList, lots } = await import('../lib/features/luck/rules.js');
        for (const lot of lots) {
          const charm = await readFile(
            new URL('../public/apps/luck/luckySignName/' + lot.luckyCharm + '.png', import.meta.url)
          );
          assert.equal((await sharp(charm).metadata()).format, 'png');
        }
        const compile = (Card, data) =>
          new Component().compile({ component: createElement(Card, { data }) }, 'local');
        const history = await compile(History, {
          playerData: [
            { id: 999, ts: 1 },
            { id: 0, ts: Date.now() },
          ],
          fortuneList,
        });
        assert.ok(!history.includes('NaN') && history.includes('最近 1 次抽签'));
        const theme = cfg.getConfig('theme');
        const before = theme.header_visible;
        try {
          theme.header_visible = false;
          const compact = await compile(Question, {
            choices: [{ title: '选项' }],
            tip: '回复序号',
            level: '简单',
            points: 1,
            seconds: 20,
            url: 'test.png',
          });
          assert.doesNotMatch(compact, /回复选项序号|回复序号|如 \/0/);
          assert.ok(compact.includes('限时 20 秒') && !compact.includes('class="cc-cover"'));
        } finally {
          theme.header_visible = before;
        }
        const image = await Pictures('help', {
          data: {
            title: '奶酪帮助',
            desc: 'Cheese Menu',
            overview: true,
            list: cfg.getConfig('help').default,
          },
        });
        const meta = await sharp(image).metadata();
        assert.ok(meta.width >= 500 && meta.height > 100 && meta.height < meta.width * 1.8);
        console.log('help', meta.width, meta.height, image.length);
        const result = await app.dispatch(event('/今日运势'));
        assert.deepEqual(result.errors, []);
        assert.ok(result.messages.length);
        assert.equal(luck.getUser('alice').isTested, true);
        assert.doesNotMatch(result.messages.map((m) => m.text).join(''), /碎片余额|持有 \d+ 个/);
        assert.ok(result.messages.some((m) => m.commands.includes('/历史运势')));
        await t.test('查看群友运势时只展示发起者可用的赠送操作', async () => {
          await reply('/今日运势', { UserId: 'view-target' });
          luck.saveUser({ ...luck.getUser('view-target'), blessNums: 1, curseNums: 0 });
          luck.saveUser({ ...luck.ensureUser('viewer'), blessNums: 0, curseNums: 1 });
          const viewed = await reply('/今日运势', {
            UserId: 'viewer',
            MessageMentions: [{ IsBot: false, UserId: 'view-target' }],
          });
          assert.ok(viewed.commands.includes('/诅咒') && !viewed.commands.includes('/祝福'));
        });
        const repeat = await reply('/今日运势');
        assert.ok(repeat.types.includes('Image') && !repeat.types.includes('Text'));
        const render = BrowserManager.prototype.render;
        try {
          BrowserManager.prototype.render = async () => {
            throw new Error('模拟出图失败');
          };
          const fallback = await reply('/今日运势');
          assert.match(fallback.text, /碎片余额：\d+ 个/);
          assert.ok(fallback.commands.includes('/历史运势') && !fallback.types.includes('Image'));
        } finally {
          BrowserManager.prototype.render = render;
        }
        await t.test('五星改命升到七星，展示扣费与可用次数，不重复余额', async () => {
          const before = luck.getUser('alice');
          const old = before.list.at(-1);
          try {
            luck.replaceLastHistory('alice', fortuneList.find((sign) => sign.stars === 5).id, Date.now());
            luck.saveUser({ ...before, debris: 12, isTested: true });
            const changed = await reply('/逆天改命');
            assert.equal(luck.getUser('alice').debris, 5);
            assert.ok(changed.types.includes('Image'));
            assert.match(
              changed.text,
              /改命成功！\n消耗 7 个碎片，补回 0 个。\n获得祝福和诅咒机会，各 1 次。/
            );
            assert.doesNotMatch(changed.text, /碎片余额/);
            assert.doesNotMatch((await reply('/今日运势')).text, /改命成功|消耗 7/);
          } finally {
            luck.replaceLastHistory('alice', old.id, old.ts);
            luck.saveUser(before);
          }
        });
        const { getGlobalNs } = await import('alemonjs-shared-store');
        const ns = getGlobalNs();
        const originalStore = ns.getGlobalEventStore;
        const avatar = new URL('../public/cheese.png', import.meta.url).pathname;
        const members = { alice: { username: '爱丽丝', avatar }, bob: { username: '鲍勃', avatar } };
        ns.getGlobalEventStore = () => ({
          getGroup: () => ({ members }),
          getUsers: () => members,
          findMember: (_platform, _botId, UserId) => members[UserId],
        });
        try {
          for (let i = 0; i < 26; i++) {
            const id = 'rank-' + i;
            members[id] = { username: '排名测试' + i, avatar };
            meme.savePlayer('group-1', id, 100 + i);
            luck.saveUser({ ...luck.ensureUser(id), debris: 100 + i });
            if (i < 17) {
              const other = 'partner-' + i;
              members[other] = { username: '伴侣' + i, avatar };
              marriage.setFavor(marriage.createMarriage(id, other).marriageId, 100 + i);
            }
          }
          for (const cmd of ['奶酪帮助', '奶酪帮助 工具', '奶酪帮助 素材']) {
            const guest = event(cmd);
            guest.UserId = 'guest';
            guest.IsMaster = false;
            const res = await app.dispatch(guest);
            assert.deepEqual(res.errors, []);
            assert.ok(res.messages.some((m) => m.nodes.some((n) => n.type === 'Image')));
            const commands = res.messages.flatMap((m) => m.commands);
            assert.ok(commands.includes('/奶酪素材'));
            if (cmd !== '奶酪帮助 素材') assert.ok(commands.includes('/奶酪帮助 素材'));
          }
          const homeHelp = await reply('/奶酪帮助');
          assert.deepEqual(
            homeHelp.commands.slice(0, 5),
            ['运势', '识梗', '群友', '工具', '素材'].map((name) => '/奶酪帮助 ' + name)
          );
          const materialHelp = await reply(homeHelp.commands.find((c) => c === '/奶酪帮助 素材'));
          assert.ok(materialHelp.types.includes('Image'));
          assert.ok(materialHelp.commands.includes('/奶酪帮助'));
          assert.ok(materialHelp.commands.includes('/奶酪素材'));
          const statusCard = await reply(materialHelp.commands.find((c) => c === '/奶酪素材'));
          assert.ok(statusCard.commands.includes('/奶酪检查素材'));
          assert.ok(statusCard.commands.includes('/奶酪清理缓存'));
          const missingCard = await reply(materialHelp.commands.find((c) => c === '/奶酪缺失素材'));
          assert.ok(missingCard.commands.includes('/奶酪修复素材 识梗'));
          assert.ok(missingCard.commands.includes('/奶酪素材'));
          for (const [title, lastPage] of [
            ['/懂王排行', 4],
            ['/运势财富榜', 4],
            ['/亲密排行', 3],
          ]) {
            const first = await reply(title + ' 1');
            assert.ok(!first.commands.includes(title + '0') && first.commands.includes(title + '2'), title);
            let card = first;
            for (let n = 2; n <= lastPage; n++) {
              const next = card.commands.find((c) => c === title + n);
              assert.ok(next, title + n);
              card = await reply(next);
              assert.ok(card.types.includes('Image') && card.commands.includes(title + (n - 1)), title + n);
            }
            assert.ok(!card.commands.includes(title + (lastPage + 1)));
            const back = await reply(card.commands.find((c) => c === title + (lastPage - 1)));
            assert.ok(back.commands.includes(title + lastPage));
            const mine = await reply(first.commands.find((c) => c === title));
            assert.ok(
              mine.commands.includes(title + (lastPage - 1)) && !mine.commands.includes(title + lastPage),
              title
            );
            const overflow = await reply('#' + title.slice(1) + (lastPage + 1));
            assert.match(overflow.text, /超过页数/);
            assert.ok(overflow.commands.includes(title + '1'));
          }
          await t.test('查询无正文，普通互动走文本，里程碑仅首次触发，告别卡不阻塞解除', async () => {
            const id = 'pair-a',
              partner = 'pair-b';
            const ev = { UserId: id, UserName: '星空下的旅人' };
            members[id] = { username: '星空下的旅人', avatar };
            members[partner] = { username: '小雨', avatar };
            const newPair = await reply('/强娶', {
              ...ev,
              MessageMentions: [{ IsBot: false, UserId: partner }],
            });
            assert.ok(newPair.types.includes('Image') && newPair.types.includes('Text'), newPair.text);
            const pair = marriage.findMarriageByUser(id);
            assert.ok(pair);
            const query = await reply('/我对象呢', ev);
            assert.ok(query.types.includes('Image') && !query.types.includes('Text'));
            const interact = async (favor) => {
              marriageStore.db.prepare('DELETE FROM marry_favor_cd WHERE user_id=?').run(id);
              marriage.setFavor(pair.marriageId, favor);
              return reply('/老婆亲亲', ev);
            };
            assert.ok((await interact(9.99)).types.includes('Image'));
            assert.ok(!(await interact(9.99)).types.includes('Image'));
            const goodbye = await reply('/确认离婚', ev);
            assert.ok(goodbye.types.includes('Image') && goodbye.types.includes('Text'));
            assert.ok(!marriage.findMarriageByUser(id));
            delete members[id];
            delete members[partner];
          });
          const settings = await reply('/奶酪设置');
          const links = settings.commands.filter((c) => c.startsWith('/奶酪设置 '));
          assert.deepEqual(
            links,
            ['主题1', '主题2', '主题3', 'AI', '识梗', '流程图'].map((s) => '/奶酪设置 ' + s)
          );
          for (const link of links) {
            const detail = await reply(link);
            assert.ok(detail.types.includes('Image') && detail.commands.includes('/奶酪设置'), link);
          }

          const embedded = await reply('md 看图识梗 搜索图片 奶酪设置');
          assert.equal(embedded.types.filter((type) => type === 'Image').length, 1);
          assert.ok(embedded.commands.includes('/mm'));
          assert.equal(meme.getGroup('group-1').status, 'idle');
          const dm = await app.dispatch(
            app.events.privateMessage({
              platform: 'qq-bot',
              userId: 'alice',
              botId: 'bot-a',
              text: '奶酪帮助',
            })
          );
          const actions = dm.messages.flatMap((m) => m.commands);
          assert.ok(actions.includes('/md') && !actions.includes('/看图识梗'));
          for (const [cmd, action] of [
            ['奶酪帮助', '/奶酪帮助 识梗'],
            ['/奶酪素材', '/奶酪安装素材 全部'],
            ['/奶酪帮助 识梗', '/看图识梗'],
            ['/奶酪帮助 运势', '/历史运势'],
            ['/奶酪帮助 群友', '/亲密排行'],
            ['/奶酪帮助 工具', '/奶酪设置'],
            ['奶酪帮助 工具', '/奶酪帮助 素材'],
            ['我的帮助', '/奶酪帮助'],
            ['奶酪设置', '/奶酪帮助'],
            ['历史运势', '/今日运势'],
            ['懂王排行', '/看图识梗'],
            ['/亲密排行', '/我对象呢'],
            ['我对象呢', '/亲密排行'],
            ['/运势财富榜', '/历史运势'],
            ['#md', '/mm'],
            ['/运气', '/历史运势'],
            ['/运势财富榜1', '/今日运势'],
            ['/亲密排行1', '/我对象呢'],
            ['/mm', '/md'],
          ]) {
            const card = await reply(cmd);
            assert.ok(card.types.includes('Image'), cmd + ' ' + card.types.join(','));
            assert.ok(card.commands.includes(action), cmd);
            if (cmd === '/奶酪帮助 群友')
              for (const c of ['/娶群友', '/嫁群友', '/强娶', '/强嫁', '/抢群友'])
                assert.ok(card.commands.includes(c), c);
            if (cmd === '/奶酪帮助 工具')
              for (const c of ['/奶酪查看帮助配置', '/奶酪更改帮助配置'])
                assert.ok(card.commands.includes(c), c);
            if (cmd.startsWith('/奶酪帮助 ')) assert.ok(card.commands.includes('/奶酪帮助'));
          }
        } finally {
          ns.getGlobalEventStore = originalStore;
        }
        await t.test('动画及亲密生图设置支持聊天和管理面板', async () => {
          const { saveSettings } = await import('../lib/features/setting/service.js');
          const fields = [
            ['改命动画开启', 'luck_animation', false, true],
            ['改命动画等待时间', 'luck_animation_seconds', 0, 3],
            ['亲密里程碑生图', 'favor_milestones', false, true],
          ];
          for (const [name, key, value] of fields) {
            const saved = await reply('/奶酪设置' + name + value);
            assert.ok(saved.types.includes('Image') && saved.text.includes('设置已保存'), name);
            assert.equal(cfg.getConfig('theme')[key], value);
          }
          assert.throws(
            () => saveSettings({ key: 'theme', value: [{ prop: 'luck_animation_seconds', value: 61 }] }),
            /60/
          );
          await saveSettings({ key: 'theme', value: fields.map(([, prop, , value]) => ({ prop, value })) });
          for (const [, key, , value] of fields) assert.equal(cfg.getConfig('theme')[key], value);
        });
        await t.test('默认帮助更新复用导航，自定义帮助跨组分页', async () => {
          const old = cfg.getConfig('help');
          const custom = old.custom;
          const save = (data) => reply('/奶酪更改帮助配置+' + JSON.stringify(data));
          const home = await save({ default: old.default });
          assert.ok(home.types.includes('Image') && home.commands.includes('/奶酪帮助 识梗'));
          const list = Array.from({ length: 17 }, (_, i) => ({ label: '/预览' + i, desc: '自定义说明' }));
          try {
            const first = await save({ custom: { ...custom, list: [{ title: '测试', list }] } });
            assert.ok(first.commands.includes('/奶酪自定义帮助第2页'));
            const middle = await reply('/奶酪自定义帮助第2页');
            assert.ok(middle.types.includes('Image') && middle.commands.includes('/奶酪自定义帮助第1页'));
            assert.ok(middle.commands.includes('/奶酪自定义帮助第3页'));
            const last = await reply('/奶酪自定义帮助第3页');
            assert.ok(
              last.commands.includes('/奶酪自定义帮助第2页') &&
                !last.commands.includes('/奶酪自定义帮助第4页')
            );
          } finally {
            await cfg.setYamlAll('help', { custom });
          }
        });
        const saved = await reply('/奶酪设置识梗间隔10');
        assert.ok(saved.types.includes('Image') && saved.text.includes('设置已保存'));
        const helpUpdated = await reply(
          '/奶酪更改帮助配置+' + JSON.stringify({ custom: cfg.getConfig('help').custom })
        );
        assert.ok(helpUpdated.types.includes('Image') && helpUpdated.text.includes('帮助配置已更新'));
        const originalFetch = globalThis.fetch;
        const logo = await readFile(new URL('../public/apps/geng/question/0.png', import.meta.url));
        const imageUrl = 'data:image/png;base64,' + logo.toString('base64');
        await t.test('缺失素材按六项分页，首尾按钮和状态回退', async () => {
          const { missing } = await import('../lib/infrastructure/materials/index.js');
          const saved = [...missing];
          missing.clear();
          try {
            assert.match((await reply('/奶酪缺失素材')).text, /暂无缺失/);
            for (let i = 0; i < 13; i++) missing.add('识梗/素材目录/场景-' + i + '.png');
            const first = await reply('/奶酪缺失素材');
            assert.ok(first.types.includes('Image') && first.commands.includes('/奶酪缺失素材 第2页'));
            const last = await reply('/奶酪缺失素材 第3页');
            assert.ok(
              last.commands.includes('/奶酪缺失素材 第2页') && !last.commands.includes('/奶酪缺失素材 第4页')
            );
          } finally {
            missing.clear();
            for (const key of saved) missing.add(key);
          }
        });
        const inspection = await reply('/奶酪检查素材');
        assert.ok(inspection.types.includes('Image') && inspection.commands.includes('/奶酪素材'));
        const settings = await reply('/奶酪查看帮助配置');
        assert.ok(settings.commands.includes('/奶酪更改帮助配置'), settings.text.slice(0, 60));
        if (settings.commands.includes('/奶酪查看帮助配置 2')) {
          const nextPage = await reply('/奶酪查看帮助配置 2');
          assert.ok(nextPage.commands.includes('/奶酪查看帮助配置 1'));
        }
        await cfg.setConfig(true, ['enabled'], 'composite_img');
        const guide = await reply('/头像合成帮助');
        assert.ok(guide.types.includes('Image') && guide.commands.includes('/混合模式'));
        await t.test('混合模式四页导航、全局编号和降级提示', async () => {
          const { mixMode } = await import('../lib/features/uni_emotions/utils/mixMode.js');
          let command = '/混合模式';
          for (let page = 1; page <= 4; page++) {
            const card = await reply(command);
            assert.ok(card.types.includes('Image'));
            const modes = card.commands.filter((c) => /^\/混合模式\d+$/.test(c));
            assert.deepEqual(
              modes,
              Array.from({ length: 4 }, (_, n) => '/混合模式' + ((page - 1) * 4 + n + 1))
            );
            assert.equal(card.commands.includes('/混合模式第' + (page - 1) + '页'), page > 1);
            command = '/混合模式第' + (page + 1) + '页';
            assert.equal(card.commands.includes(command), page < 4);
          }
          assert.match((await reply('/混合模式第5页')).text, /共 4 页/);
          assert.match((await reply('/混合模式0')).text, /1 到 16/);
          for (let id = 1; id <= 16; id++) {
            const selected = await reply((id === 1 ? '' : id === 2 ? '#' : '/') + '混合模式' + id);
            assert.ok(selected.text.includes('【' + mixMode[id - 1].desc + '】'));
            assert.ok(selected.commands.includes('/混合模式第' + Math.ceil(id / 4) + '页'));
          }
          try {
            BrowserManager.prototype.render = async () => {
              throw new Error('模拟混合模式出图失败');
            };
            const back = await reply('/混合模式第3页');
            assert.match(back.text, /当前 16 · 亮度/);
            assert.match(back.text, /\/混合模式9  强光/);
            assert.doesNotMatch(back.text, /\/混合模式13/);
            assert.ok(back.commands.includes('/混合模式第2页'));
          } finally {
            BrowserManager.prototype.render = render;
            await reply('/混合模式4');
          }
        });
        try {
          const started = Promise.withResolvers();
          const delayed = Promise.withResolvers();
          globalThis.fetch = async (url, init) => {
            if (String(url).startsWith('https://api.soutushenqi.com/')) {
              if (new URLSearchParams(init.body).get('search_word') === '慢请求') {
                started.resolve();
                await delayed.promise;
                return Response.json({ code: 200, data: [{ largeUrl: imageUrl, tagList: '过期' }] });
              }
              const page = new URLSearchParams(init.body).get('page');
              const data = Array.from({ length: page === '0' ? 15 : 1 }, () => ({
                largeUrl: imageUrl,
                tagList: '星星',
                detailInfo: '素材',
              }));
              return Response.json({ code: 200, data });
            }
            return originalFetch(url, init);
          };
          const stale = reply('/搜索图片慢请求');
          await started.promise;
          const search = await reply('/搜索图片星星').finally(() => delayed.resolve());
          assert.equal((await stale).types.length, 0);
          const saved = JSON.parse(await readFile(files + '/maskDB.json', 'utf8'));
          assert.equal(saved[0].tagList, '星星');
          assert.ok(search.types.includes('Image'));
          const preview = await reply(search.commands[0]);
          assert.ok(preview.types.includes('Image'));
          assert.match(preview.commands[0], /^\/合成头像0 @/);
          const next = await reply(search.commands.find((c) => c.startsWith('/搜索图片翻页1')));
          assert.ok(next.commands.some((c) => c.startsWith('/搜索图片翻页0')));
          assert.match((await reply(preview.commands[0])).text, /已更新/);
          const previous = await reply('/搜索图片第1页');
          assert.ok(previous.commands.some((c) => c.startsWith('/搜索图片翻页1')));
          const shortcut = await reply('/第2页');
          assert.ok(shortcut.commands.some((c) => c.startsWith('/搜索图片翻页0')));
          for (const command of ['/第1页', '/第2页']) {
            const numbered = await reply(command);
            assert.ok(numbered.types.includes('Image'), command);
          }
          await reply('/搜索图片第1页');
          const composed = await reply('/合成头像0');
          assert.ok(composed.types.includes('Image'));
          assert.ok(composed.commands.some((c) => c.startsWith('/混合模式 @')));
          const changed = await reply('/混合模式16');
          const wrap = changed.commands.find((c) => c.startsWith('/混合模式1 @'));
          assert.ok(changed.types.includes('Image') && wrap);
          assert.match(changed.text, /已切换为亮度/);
          assert.ok((await reply(wrap)).commands.some((c) => c.startsWith('/混合模式16 @')));
          assert.ok((await reply('/合成头像1')).types.includes('Image'));
          assert.match((await reply(wrap)).text, /素材已切换/);
          const bound = (await reply('/混合模式')).commands.find((c) => c.startsWith('/混合模式2 @'));
          await reply('/搜索图片星星');
          await reply('/合成头像0');
          assert.match((await reply(bound)).text, /素材已切换/);
        } finally {
          globalThis.fetch = originalFetch;
          await cfg.setConfig(false, ['enabled'], 'composite_img');
        }
        const timeout = await Pictures('memeQs', {
          data: { url: avatar, timeout: true, answer: '【3】示例答案', level: '困难', points: 3, tip: '' },
        });
        assert.ok((await sharp(timeout).metadata()).width >= 500);
        await cfg.setConfig(true, ['merge_img'], 'meme');
        assert.equal(cfg.getConfig('meme').merge_img, true);
        const merged = await reply('/看图识梗');
        assert.ok(merged.types.includes('Image'));
        assert.ok(!merged.types.includes('Text'));
        assert.doesNotMatch(merged.text, /回复序号/);
        await cfg.setConfig(true, ['merge_result'], 'meme');
        assert.doesNotMatch(merged.text, /限时|选项/);
        assert.equal(merged.commands.filter((c) => c.startsWith('/奶酪答题')).length, 4);
        try {
          globalThis.fetch = async () => new Response(logo, { headers: { 'content-type': 'image/png' } });
          for (const [level, count] of [
            ['简单', 4],
            ['一般', 6],
            ['困难', 8],
            ['地狱', 12],
          ]) {
            await reply('/识梗难度设置' + level);
            const question = await reply('/看图识梗');
            const keys = question.commands.filter((c) => c.startsWith('/奶酪答题'));
            assert.equal(keys.length, count);
            assert.ok(question.types.includes('Image'));
            const index = meme.getGroup('group-1').ans;
            const result = await reply(keys[count === 6 ? (index + 1) % count : index]);
            assert.ok(result.types.includes('Image'));
            assert.ok(result.commands.includes('/懂王排行'));
            const end = result.commands.find((c) => c.startsWith('/奶酪结束'));
            assert.ok(end);
            await reply(end);
            assert.equal(meme.getGroup('group-1').status, 'idle');
          }
        } finally {
          globalThis.fetch = originalFetch;
          console.log('audit total', auditedMessages, auditedCommands);
          await cfg.setConfig(false, ['merge_img'], 'meme');
          await call('set_meme_degree', { degree: '简单' });
        }
      });
    await t.test('无编号取消不延长原操作的有效期', async (t) => {
      t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
      await reply('/奶酪清理缓存');
      t.mock.timers.tick(59000);
      const prompt = await reply('/奶酪取消素材操作');
      t.mock.timers.tick(1000);
      assert.match((await reply(prompt.commands[0])).text, /失效/);
      assert.match((await reply('/奶酪取消素材操作')).text, /没有待取消/);
    });
    await t.test('同进程卸载后再次挂载，恢复三库与配置', async () => {
      await call('start_meme');
      const confirmation = await reply('/奶酪清理缓存');
      const saving = cfg.setConfig('saved', ['beforeClose'], 'theme');
      await app.unmount('alemonjs-cheese');
      await saving;
      await assert.rejects(cfg.setConfig('late', ['beforeClose'], 'theme'), /已关闭/);
      assert.equal(luck.db.open, false);
      await writeFile(files + '/config/meme.yaml', 'timeout: 20\ninterval: 10\nmerge_img: true\n');
      await app.mount(plugin, {}, 'alemonjs-cheese');
      assert.equal(cfg.getConfig('meme').merge_result, true);
      assert.equal(cfg.getConfig('theme').legacyB, 'b');
      assert.equal(cfg.getConfig('theme').beforeClose, 'saved');
      assert.match((await reply(confirmation.commands[0])).text, /失效/);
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
    await t.test('清理会话后迟到的搜索结果不会覆盖索引', async (t) => {
      const { clearSessions } = await import('../lib/app/sessions.js');
      const enabled = cfg.getConfig('composite_img').enabled === true;
      await cfg.setConfig(true, ['enabled'], 'composite_img');
      const before = await readFile(files + '/maskDB.json', 'utf8');
      const entered = Promise.withResolvers();
      const gate = Promise.withResolvers();
      t.mock.method(globalThis, 'fetch', async () => {
        entered.resolve();
        await gate.promise;
        return Response.json({ code: 200, data: [{ detailInfo: 'stale' }] });
      });
      const search = reply('/搜索图片 延迟');
      try {
        await entered.promise;
        // alemonjs/testing 要求事件结束后才能卸载，这里直接触发卸载时的会话清理。
        clearSessions();
      } finally {
        gate.resolve();
        await search;
      }
      assert.equal(await readFile(files + '/maskDB.json', 'utf8'), before);
      await cfg.setConfig(enabled, ['enabled'], 'composite_img');
    });
    await t.test('损坏的旧配置不阻塞挂载，修正后可再次导入', async () => {
      const { unlink } = await import('node:fs/promises');
      await app.unmount('alemonjs-cheese');
      await unlink(files + '/config/mermaid.yaml');
      await writeFile(root + '/config/mermaid.yaml', 'use_theme: [');
      await app.mount(plugin, {}, 'alemonjs-cheese');
      assert.equal(cfg.getConfig('mermaid').use_theme, false);
      assert.equal(await readFile(root + '/config/mermaid.yaml', 'utf8'), 'use_theme: [');
      await assert.rejects(readFile(files + '/config/mermaid.yaml'), { code: 'ENOENT' });
      await writeFile(root + '/config/mermaid.yaml', 'use_theme: true\n');
      await app.unmount('alemonjs-cheese');
      await app.mount(plugin, {}, 'alemonjs-cheese');
      assert.equal(cfg.getConfig('mermaid').use_theme, true);
    });
    await t.test('跨零点先抽签再触发每日任务，不重复领奖或追加记录', async (t) => {
      const { drawLuck } = await import('../lib/features/luck/service.js');
      const { fortuneList } = await import('../lib/features/luck/rules.js');
      const candidates = fortuneList.filter((sign) => sign.stars === 3);
      await app.unmount('alemonjs-cheese');
      t.mock.timers.enable({
        apis: ['Date', 'setInterval'],
        now: new Date(2026, 11, 29, 23, 59, 55).getTime(),
      });
      await app.mount(plugin, {}, 'alemonjs-cheese');
      const id = 'early-draw';
      const draw = (user) => drawLuck(luck.ensureUser(user), candidates);
      draw('yesterday-only');
      draw(id);
      assert.equal(luck.getUser(id).debris, 4);
      t.mock.timers.tick(6000); // 00:00:01
      draw(id);
      assert.equal(luck.getUser(id).debris, 8);
      t.mock.timers.tick(4000); // 00:00:05 第一次心跳
      const tested = luck.getUser(id).isTested;
      t.mock.timers.tick(1000); // 00:00:06
      const again = draw(id);
      const user = luck.getUser(id);
      assert.deepEqual([tested, again.addDebris, user.debris, user.list.length], [true, 0, 8, 2]);
      assert.equal(
        luck.db.prepare('SELECT is_tested FROM luck_users WHERE user_id = ?').get('yesterday-only').is_tested,
        0
      );
      await reply('/刷新运势');
      assert.equal(luck.getUser(id).isTested, false);
    });
  } finally {
    await app.dispose();

    getConfig().dispose();
    for (const db of [luck.db, meme.db, marriageStore.db]) assert.equal(db.open, false);
    process.chdir(original);
    await rm(dir, { recursive: true, force: true });
  }
});
