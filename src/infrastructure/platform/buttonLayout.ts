export type Button = readonly [label: string, data: string, mode?: 'input'];
export type Buttons = readonly (readonly Button[])[];

export function buttonLayout(groups: Buttons) {
  const seen = new Set<string>();
  const labels = new Set<string>();
  const rows: Button[][] = [];
  for (const group of groups) {
    let row: Button[] = [];
    let width = 0;
    for (const [name, raw, mode] of group) {
      // 发送时统一使用 /，兼容旧按钮定义。参数、轮次标识和链接保持原样。
      const command = raw.trim();
      const data = command.startsWith('https://') ? command : '/' + command.replace(/^[#/]+/, '');
      if (!name.trim() || data === '/' || seen.has(data)) continue;
      seen.add(data);
      const chars = Array.from(name.trim());
      let label = chars.slice(0, 4).join('');
      for (let n = 2; labels.has(label); n++) {
        label = chars.slice(0, 4 - String(n).length).join('') + n;
      }
      labels.add(label);
      const size = Array.from(label).length;
      if (!row.length || row.length === 5 || width + size > 8) {
        row = [];
        rows.push(row);
        width = 0;
      }
      row.push([label, data, mode]);
      width += size;
    }
  }
  if (rows.length <= 5) return rows;
  const all = rows.flat();
  if (all.length > 25) throw new RangeError('按钮超过 25 个，请分页');
  const columns = Math.ceil(all.length / 5);
  return Array.from({ length: Math.ceil(all.length / columns) }, (_, i) =>
    all.slice(i * columns, (i + 1) * columns)
  );
}

export function pageButtons(command: string, page: number, pages: number): Button[] {
  const row: Button[] = [];
  if (page > 1) row.push(['上一页', command + (page - 1)]);
  if (pages > 1) row.push(['我的排名', command]);
  if (page < pages) row.push(['下一页', command + (page + 1)]);
  return row;
}

export function numberButtons(count: number, command: (index: number) => string): Button[][] {
  const rows: Button[][] = [];
  const columns = count <= 4 ? count : count === 6 ? 3 : 4;
  for (let i = 0; i < count; i++) {
    if (i % columns === 0) rows.push([]);
    rows.at(-1)!.push([String(i), command(i)]);
  }
  return rows;
}
