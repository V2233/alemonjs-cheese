# 奶酪插件 · alemonjs-cheese

ALemonJS 群聊娱乐插件。群里发送 `/奶酪帮助` 查看菜单，发送 `/今日运势` 抽签、`/看图识梗` 开一局抢答，或用 `/娶群友` 随机匹配伴侣。

| 我想做什么 | 从这里开始 |
| --- | --- |
| 查指令、积分、碎片和亲密度规则 | [玩家指南](docs/player.md) |
| 安装插件、设置主题、备份或升级 | [管理员手册](docs/admin.md) |
| 让 AgentLink 调用奶酪 | [Expose 接入与 14 个动作](docs/expose.md) |
| 运行源码、添加玩法、执行测试 | [开发与验收](docs/development.md) |

## 素材包

本分支内置 24 张看图识梗题图。机器人主人发送 `/奶酪素材` 查看状态，发送 `/奶酪安装素材 全部` 安装 [完整题库](https://github.com/V2233/alemonjs-cheese/tree/materials-meme) 和 [运势动画](https://github.com/V2233/alemonjs-cheese/tree/materials-luck)。支持分包更新、离线安装和旧版原图。详见[素材管理](docs/admin.md#可选素材管理)。

## 快速安装

本文对应本仓库当前源码。包版本仍为 `1.1.6`，已发布的同版本包可能与当前源码不同。要运行本次重构，请按[源码开发步骤](docs/development.md)构建。

使用已发布的插件时，在 ALemonJS 机器人项目中运行 `yarn add alemonjs-cheese`。如果在 Yarn Classic 工作区根目录安装，可加 `-W`。当前源码要求宿主提供 `alemonjs@^2.1.145`。

将插件追加到宿主 `alemon.config.yaml` 的 `apps`，保留已有插件和其他设置。

```yaml
apps:
  - alemonjs-cheese
```

启动或重启机器人，确认日志中出现 `[alemonjs-cheese] Loaded successfully!`。发送 `/奶酪帮助` 检查图片回复，再发 `/今日运势` 验证数据读写。

## 功能状态

| 状态 | 功能 |
| --- | --- |
| 默认可用 | 今日运势、看图识梗、娶群友、自定义帮助、Markdown 和 Mermaid 转图、聊天设置 |
| 需要配置 | Web 管理页需要宿主端口。Expose 需要授权。头像合成默认暂停，启用后依赖外部图库 |
| 未开放 | AI 应答、职业、商店、经济系统、子女玩法。保留的配置或数据表不代表这些玩法已开放 |

基础玩法无需额外部署数据库服务。玩家数据仍在 `.data/alemonjs-cheese/` 的三个 SQLite 库中。配置、素材索引、新装素材包和动态图片缓存通过 `@alemonjs/db` 的 FileStore 管理，默认目录为 `data/files/alemonjs-cheese/`。

升级时请保留原目录，首次启动会读取旧配置和索引。备份范围和自定义目录见[数据与升级说明](docs/admin.md#数据与升级)。
