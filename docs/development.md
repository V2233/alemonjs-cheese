# 开发与验收

[返回首页](../README.md) · [玩家指南](player.md) · [管理员手册](admin.md) · [Expose 动作表](expose.md)

## 搭建本地环境

已验证的环境为 Node.js 22.22.3 和 Yarn Classic 1.22.22。根工程和 `frontend/` 分别维护 `package.json` 与 `yarn.lock`。在仓库根目录执行下列命令。

```sh
yarn install --frozen-lockfile
yarn install-fe
yarn test
```

`yarn dev` 通过 `app.ts` 加载 `src/index.ts`。需要真实平台连接时，在本机准备宿主配置和适配器凭据。离线回归使用 ALemonJS 测试宿主，无需连接 QQ。

开发 Web 管理页时，在另一个终端运行 `yarn dev-fe`，访问开发服务器输出的 `/apps/alemonjs-cheese/` 路径。开发代理将 `/apps/alemonjs-cheese/api` 转发到本机 17187 端口，需同时运行提供配置接口的宿主。

## 模块关系

```mermaid
flowchart LR
  Chat[群聊或私聊] --> Router[消息路由]
  Router --> Response[指令处理]
  Response --> Features[玩法服务]
  Caller[获授权的插件] --> Expose[Expose 鉴权]
  Expose --> Features
  Features --> Store[各玩法 SQLite 存储]
  Response --> Render[React 卡片与 JSXP]
  Render --> Reply[平台回复]
  Response --> Reply
  Web[Web 管理页] --> API[Koa 配置接口]
  API --> Settings[设置服务]
  Settings --> YAML[用户 YAML]
```

| 目录或文件 | 修改场景 |
| --- | --- |
| `src/index.ts`、`src/app/lifecycle.ts` | 注册插件，启动每日任务，卸载时释放资源，重新挂载时重开数据库 |
| `src/router.ts`、`src/response/` | 增加指令、匹配事件、提取提及对象、组织回复 |
| `src/features/` | 调整业务规则、数据读写和 React 卡片。主要玩法为 `luck`、`marry`、`meme` |
| `src/expose/` | 定义动作、参数、返回结构、调用方和用户权限 |
| `src/infrastructure/` | 管理 SQLite 连接、平台消息、群成员数据及浏览器渲染 |
| `src/shared/` | 共享组件、样式、分页和通用工具 |
| `src/app/config.ts`、`src/app/yamlHandler.ts` | 声明配置项、补齐默认值、监听和写入用户配置 |
| `src/api-router.ts`、`frontend/src/` | 处理配置 API、页面展示和保存 |
| `src/desktop.ts` | 桌面侧栏入口与 WebView 消息处理 |
| `experiments/` | 保存未注册的旧 AI 和婚姻经济方案，不参与插件构建 |

## 修改一个玩法

以识梗为例，先确定改动属于哪一层。

1. **修改积分或出题逻辑**时，从 `src/features/meme/service.ts` 开始。发题记录本题难度，答题时按该难度结算，切换难度只影响下一题。
2. **新增聊天指令**时，核对 `src/router.ts` 及 `src/response/meme/res.ts`。不属于本插件的消息要传给后续处理器。例如没有进行中的题目时，普通数字应放行。
3. **增加跨插件能力**时，在 `src/expose/meme.ts` 定义动作，复用玩法服务，核对 `src/expose/index.ts` 汇总入口，并同步动作清单、测试和接入文档。
4. **修改存储**时，保留现有路径和用户标识，验证旧库可以打开并继续写入。数据库重新打开后要重新准备 SQL 语句，避免引用已关闭连接。
5. **修改帮助或配置**时，同步 `config/default_config/`、管理页描述和玩家指南。不要把本机的用户配置复制进模板。

## 构建和验证命令

| 命令 | 检查内容或产物 |
| --- | --- |
| `yarn typecheck` | 插件 TypeScript 类型检查 |
| `yarn lint`、`yarn check-format` | ESLint 与 Prettier 只读检查 |
| `yarn lint:fix`、`yarn format` | 自动修复和格式化，会修改文件 |
| `yarn test` | 类型检查、ESLint、构建插件，随后用 Node 测试运行器执行 `test/*.test.mjs` |
| `yarn test:render` | 追加 JSXP 帮助卡片和聊天运势渲染，需要 Chrome 或 Chromium |
| `yarn view` | 启动 JSXP 预览服务 |
| `yarn build` | 使用 LVY 构建插件至 `lib/` |
| `yarn build-fe` | 检查前端类型并使用 Vite 构建至根目录 `dist/` |
| `yarn bundle` | 按前端锁文件安装依赖，构建管理页和插件 |
| `npm pack --dry-run` | 触发打包准备并预览发布清单，不发布到 npm |

保留旧入口 `yarn dev:web`、`yarn build:web` 和 PM2 启停命令。根工程的 `typecheck` 显式使用 `typescript7` 别名。`typescript` 保留 ESLint 解析器兼容的 TypeScript 6，前端直接使用 TypeScript 7。直接运行根目录的 `tsc` 可能与项目检查命令使用不同版本。

## 回归范围

`test/expose-flows.test.mjs` 在独立临时目录中使用合成数据，`test/fixtures/` 保留提交 `7dc378c` 对应的旧表结构。`test/expose-coverage.json` 记录动作名称，不能单独证明每个动作已通过端到端测试。

- 数据兼容检查覆盖三个旧库、YAML 扩展字段和同进程重新挂载。
- 玩法检查覆盖重复抽签、历史裁剪、祝福扣次、配对、离婚确认、抢答和中途修改难度。
- 权限和配置检查覆盖拒绝未授权调用、按配置组修改同名项、密钥不回显、管理接口读写。
- 发布前另行检查真实 QQ 平台的提及、图片发送和成员列表，AgentLink 实际调用，桌面宿主侧栏，以及外部图库可用性。离线测试不涵盖这些外部环境。
