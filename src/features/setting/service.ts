import Cfg from '@src/app/config';

export function updateSetting(section: string, key: string, raw: unknown) {
  const option = Cfg.description
    .find((item) => item.key === section)
    ?.value.find((field) => field.prop === key);
  if (!option) throw new Error('未找到该配置项');
  let value = raw;
  if (typeof option.value === 'number') value = Number(raw);
  if (typeof option.value === 'boolean' && (raw === 'true' || raw === 'false')) value = raw === 'true';
  if (typeof value !== typeof option.value || (typeof value === 'number' && !Number.isFinite(value)))
    throw new Error('配置值类型错误');
  if (
    key === 'luck_animation_seconds' &&
    (typeof value !== 'number' || value < 0 || value > 60 || !String(raw ?? '').trim())
  )
    throw new Error('改命动画等待时间应为 0 至 60 秒');
  return value;
}
export function saveSettings(input: { key: string; value: { prop: string; value: unknown }[] }) {
  if (!input || !Array.isArray(input.value) || !Cfg.description.some((item) => item.key === input.key))
    throw new Error('配置项错误');
  const values = Object.fromEntries(
    input.value
      .filter(({ prop, value }) => !(input.key === 'ai' && prop === 'api_key' && value === ''))
      .map(({ prop, value }) => [prop, updateSetting(input.key, prop, value)])
  );
  return Cfg.setYamlAll(input.key, values);
}
