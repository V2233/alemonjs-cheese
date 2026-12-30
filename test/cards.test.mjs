import test from 'node:test';
import assert from 'node:assert/strict';
import { buttonLayout, numberButtons, pageButtons } from '../lib/infrastructure/platform/buttonLayout.js';

test('键盘按指令去重，保留完整参数和不同标签', () => {
  const rows = buttonLayout([
    [
      ['第一条指令', 'cmd 1'],
      ['第二条指令', '/cmd 1'],
      ['旧格式', '#cmd 1'],
      ['', 'empty'],
      ['第一条指令 2', 'cmd 2'],
    ],
  ]);
  const buttons = rows.flat();
  assert.deepEqual(
    buttons.map((b) => b[1]),
    ['/cmd 1', '/cmd 2']
  );
  assert.notEqual(buttons[0][0], buttons[1][0]);
  for (const count of [4, 6, 8, 12, 15, 25]) {
    const layout = buttonLayout(numberButtons(count, (i) => 'cmd ' + i));
    assert.ok(layout.length <= 5 && layout.every((row) => row.length <= 5));
    assert.equal(layout.flat().length, count);
  }
  assert.throws(() => buttonLayout(numberButtons(26, String)), RangeError);
});
test('排行榜翻页不越界，定位本人保留不带页码的旧指令', () => {
  const data = (p) => pageButtons('懂王排行', p, 3).map((b) => b[1]);
  assert.deepEqual(data(1), ['懂王排行', '懂王排行2']);
  assert.deepEqual(data(2), ['懂王排行1', '懂王排行', '懂王排行3']);
  assert.deepEqual(data(3), ['懂王排行2', '懂王排行']);
  assert.deepEqual(pageButtons('亲密排行', 1, 1), []);
});

test('按钮统一斜杠前缀，保留输入模式、参数和外部链接', () => {
  const rows = buttonLayout([
    [
      ['翻页', '懂王排行2'],
      ['头像', '获取图片0 @abc'],
      ['手输', '#祝福', 'input'],
      ['链接', 'https://example.com/x'],
    ],
  ]);
  assert.deepEqual(
    rows.flat().map((b) => b[1]),
    ['/懂王排行2', '/获取图片0 @abc', '/祝福', 'https://example.com/x']
  );
  assert.equal(rows.flat()[2][2], 'input');
});

test('长标签重新排版后每行至多八字，保留指令顺序和输入模式', () => {
  const items = Array.from({ length: 25 }, (_, i) => ['管理选项' + i, '/奶酪设置 ' + i, 'input']);
  const rows = buttonLayout([items]);
  assert.equal(rows.length, 5);
  for (const row of rows) assert.ok(row.reduce((sum, [label]) => sum + Array.from(label).length, 0) <= 8);
  assert.equal(new Set(rows.flat().map(([label]) => label)).size, items.length);
  assert.deepEqual(rows.flat().map(([, ...rest]) => rest), items.map(([, ...rest]) => rest));
});
