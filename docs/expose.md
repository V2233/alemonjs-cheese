# Expose 接入

[返回首页](../README.md) · [管理员手册](admin.md) · [开发与验收](development.md)

奶酪向 ALemonJS 宿主注册服务 `cheese`，目标插件名为 `alemonjs-cheese`。调用需要当前消息上下文。聊天指令与 Expose 的覆盖范围有差异，例如祝福、诅咒、改命和识梗答题仍使用聊天指令。

## 授权

Expose 默认关闭。下面的宿主配置只允许 `alemonjs-agent-link` 调用。请使用实际调用插件的注册名。

```yaml
alemonjs-cheese:
  expose:
    enabled: true
    allowed_callers:
      - alemonjs-agent-link
```

- `allowed_callers` 为显式空数组时拒绝全部调用者。省略该字段时不按名单过滤，因此建议明确填写。
- 只接受 `message.create` 或 `private.message.create` 事件，平台、机器人 ID、用户 ID 和调用方名称均须有效。操作身份来自当前事件。
- 表中标记「群聊」的动作还要求有效群标识。「主人」动作按宿主的机器人主人身份校验。其余动作仍需满足上面的通用条件。

## 最小调用

在获授权插件的消息处理函数中调用。下面的例子读取帮助信息，不触发抽签或配对。

```ts
import { Expose } from 'alemonjs';

const client = Expose.create();
const result = await client.call('cheese', 'alemonjs-cheese', 'get_help', {});
if (result.ok) {
  console.log(result.data);
}
```

先检查 `result.ok`。成功后，文本动作从 `result.data.text` 取值，结构化动作从 `result.data.data` 取值。调用成功只说明动作完成，配对和离婚还应检查业务结果中的 `success`。

## 动作清单

无参数时传 `{}`。以下 14 个名称与插件注册表一致。

| 动作 | 额外条件 | 参数 | 结果与影响 |
| --- | --- | --- | --- |
| `get_help` | 无 | 无 | 文本，返回入口及默认帮助条目数 |
| `start_luck` | 无 | 无 | 抽签并写库，返回签文、星级和碎片。重复查询不重复发放碎片 |
| `get_luck_history` | 无 | 无 | 返回 `list` 与 `averageStars`。用户不存在时会初始化记录 |
| `get_luck_rank` | 群聊 | 无 | 当前群成员的碎片排行榜 |
| `start_meme` | 群聊 | 无 | 发起新题并启动倒计时，返回题目编号、相对图片路径、选项、答案序号、时限和难度 |
| `get_meme_rank` | 群聊 | 无 | 当前群积分榜 |
| `set_meme_degree` | 群聊 | `{"degree":"困难"}` | 文本，保存群难度。可选简单、一般、困难、地狱 |
| `start_marry` | 群聊 | 无 | 尝试随机配对并写库。`success` 为 1 表示新建成功，0 时查看 `message` |
| `get_my_partner` | 无 | 无 | 返回 `married`、`partnerId` 和 `favor` |
| `get_marry_rank` | 无 | 可选 `{"page":1}` | 全库亲密榜。页码 1～100，每页 25 条，返回 `list` 和 `total` |
| `start_divorce` | 无 | 无 | 返回 `agreement`，不解除婚姻 |
| `confirm_divorce` | 无 | `{"confirm":true}` | 解除当前婚姻。只有用户明确确认后才应调用 |
| `get_settings` | 主人 | 无 | 返回配置组、字段、标题和类型，不返回配置值 |
| `update_setting` | 主人 | `{"parent":"theme","key":"model","value":"dark"}` | 文本，按字段类型转换并保存。`value` 传字符串 |

## 接入注意事项

- `start_meme` 返回的 `answerIndex` 是给调用方使用的正确答案索引。向玩家展示图片和从 0 开始的选项，不要提前展示答案。`imageUrl` 是相对插件 `public/` 目录的本地路径。受管素材可能包含 `../`，调用方应将返回值与本地 public 目录解析为文件路径，并限定在插件 public 或奶酪受管素材目录内，不要直接拼接公网地址，`difficulty` 是选项数的字符串。
- `start_divorce` 只生成协议。`confirm_divorce` 不校验是否刚刚调用过前者，调用方需要自己管理确认流程。
- `update_setting` 接受可选的 `parent`。主题和 AI 都有 `model`，请分别指定 `theme` 和 `ai`。省略分组时按第一个同名字段匹配。
- 设置读取和写入是不同权限场景。不要把私密字段的原始入参写进日志或聊天回复。
- 宿主的 HTTP 配置接口与 Expose 分开工作。管理页通过 `GET /apps/alemonjs-cheese/api/config` 读取配置，通过 `POST /apps/alemonjs-cheese/api/config/set` 保存一个配置组。
