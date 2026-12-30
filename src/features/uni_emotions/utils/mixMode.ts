export const mixMode = [
  {
    name: 'normal',
    desc: '默认',
    detail: '按素材原本的颜色和透明度覆盖头像。',
  },
  {
    name: 'multiply',
    label: '叠底',
    desc: '正片叠底',
    detail: '叠印两层颜色，让阴影更深，白色部分透出底图。',
  },
  {
    name: 'screen',
    desc: '滤色',
    detail: '像两束光叠在一起，提亮画面，黑色部分透出底图。',
  },
  {
    name: 'overlay',
    desc: '叠加',
    detail: '保留底图的明暗层次，增强画面对比。',
  },
  {
    name: 'darken',
    desc: '变暗',
    detail: '逐通道保留较暗的颜色，压低亮部。',
  },
  {
    name: 'lighten',
    desc: '变亮',
    detail: '逐通道保留较亮的颜色，提亮暗部。',
  },
  {
    name: 'color-dodge',
    label: '减淡',
    desc: '颜色减淡',
    detail: '用素材提亮底图，让亮部更接近白色。',
  },
  {
    name: 'color-burn',
    label: '加深',
    desc: '颜色加深',
    detail: '用素材加深底图，让暗部更接近黑色。',
  },
  {
    name: 'hard-light',
    desc: '强光',
    detail: '按素材的明暗强化高光和阴影，对比更强。',
  },
  {
    name: 'soft-light',
    desc: '柔光',
    detail: '像柔光照在头像上，轻微调整明暗和对比。',
  },
  {
    name: 'difference',
    desc: '差值',
    detail: '颜色越相近，结果越暗。白色区域会反转底图颜色。',
  },
  {
    name: 'exclusion',
    desc: '排除',
    detail: '类似差值，但对比更柔和，灰色区域更平缓。',
  },
  {
    name: 'hue',
    desc: '色相',
    detail: '使用素材的色相，保留头像的饱和度和亮度。',
  },
  {
    name: 'saturation',
    label: '饱和',
    desc: '饱和度',
    detail: '使用素材的饱和度，保留头像的色相和亮度。',
  },
  {
    name: 'color',
    desc: '颜色',
    detail: '用素材的色相和饱和度给头像上色，保留原有明暗。',
  },
  {
    name: 'luminosity',
    label: '明度',
    desc: '亮度/明度',
    detail: '使用素材的亮度，保留头像的色相和饱和度。',
  },
];

const perPage = 4;
export const modePageFor = (id: number) => Math.ceil(id / perPage);
export const modePages = Math.ceil(mixMode.length / perPage);
export function modePage(page: number, current: string) {
  const offset = (page - 1) * perPage;
  const items = mixMode.slice(offset, offset + perPage).map((mode, index) => ({
    ...mode,
    id: offset + index + 1,
    active: mode.name === current,
  }));
  const selected = mixMode.findIndex((mode) => mode.name === current);
  return { page, pages: modePages, items, current: selected + 1 + ' · ' + mixMode[selected].desc };
}
