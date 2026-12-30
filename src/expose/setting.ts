import { updateSetting } from '@src/features/setting/service';
import Cfg from '@src/app/config';
import {
  dataQuery,
  emptyInput,
  object,
  query,
  record,
  requireMaster,
  stringSchema,
} from '@src/expose/shared';

export const settingActions = {
  get_settings: dataQuery(
    '管理员查询奶酪配置项（只读）',
    emptyInput,
    record({
      items: {
        type: 'array',
        items: record({
          parent: stringSchema,
          key: stringSchema,
          title: stringSchema,
          type: stringSchema,
        }),
      },
    }),
    (_input, user) => {
      requireMaster(user);
      const items = Cfg.description.flatMap((cfg) =>
        cfg.value.map((prop) => ({
          parent: cfg.key,
          key: prop.prop,
          title: prop.title,
          type: typeof prop.value,
        }))
      );
      return { items };
    }
  ),
  update_setting: query(
    '管理员修改奶酪配置；parent 指定配置组，key 为设置项 prop，value 为字符串。同名项请指定 parent',
    object(
      {
        parent: { ...stringSchema, minLength: 1 },
        key: { ...stringSchema, minLength: 1 },
        value: { ...stringSchema, maxLength: 2000 },
      },
      ['key', 'value']
    ),
    async (input: { parent?: string; key: string; value: string }, user) => {
      requireMaster(user);
      const cfg = Cfg.description.find(
        (c) =>
          (input.parent === undefined || input.parent === c.key) && c.value.some((p) => p.prop === input.key)
      );
      const prop = cfg?.value.find((p) => p.prop === input.key);
      if (!cfg || !prop) throw new Error('未找到该配置项');
      const value = updateSetting(cfg.key, prop.prop, input.value);
      await Cfg.setConfig(value, [prop.prop], cfg.key);
      return prop.prop === 'api_key' ? '已更新 AI 密钥' : `已更新 ${cfg.key}.${prop.prop} = ${String(value)}`;
    },
    'write'
  ),
};
