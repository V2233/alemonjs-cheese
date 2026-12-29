import type Cfg from '@src/app/config';
export function settingPages(data: typeof Cfg.description) {
  return data.flatMap((group) => {
    const name = group.key === 'meme' ? '识梗' : group.title.replace(/设置$/, '');
    const count = Math.ceil(group.value.length / 5);
    return Array.from({ length: count }, (_, i) => ({
      name: name + (count > 1 ? i + 1 : ''),
      command: '/奶酪设置 ' + name + (count > 1 ? i + 1 : ''),
      group: { ...group, value: group.value.slice(i * 5, i * 5 + 5) },
    }));
  });
}
