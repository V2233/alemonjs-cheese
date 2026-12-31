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
  Settings --> FileStore[FileStore]
  FileStore --> YAML[用户 YAML]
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

## 静态资源和运行数据

- 随包模板、题库、清单和图片通过源码 `import` 引入。LvyJS 在开发和构建时都加载 `lvy.config.ts` 的 `cheese:` 插件。YAML、Markdown 和桌面 HTML 模板按文本导入，24 张内置题图按原始字节导入。常规图片由 LvyJS 生成资源路径。新增模板、题图或幸运物时，同步更新 `src/app/templates.ts`、`src/infrastructure/materials/builtin.ts` 或 `src/features/luck/charms.ts`。
- 用户文件由 `src/infrastructure/storage/files.ts` 绑定插件的 FileStore。调用方传入插件内的相对路径，等待写入完成后再返回成功。外部 YAML 修改由 chokidar 通知，内容仍从 FileStore 读取。
- 素材包下载在 memfs 中进行，两个文件目录交替用于更新。校验全部通过后才替换活动清单。FileStore 不提供递归删除，清理时逐一核对并删除受管图片，保留空目录供下次复用。
- `src/infrastructure/storage/legacy.ts` 仅处理升级前的文件和缓存，`sqlite.ts` 保留原库目录初始化。测试可直接建立旧版文件夹和数据库夹具，插件业务代码不应直接操作原生文件系统。

## 修改一个玩法

以识梗为例，先确定改动属于哪一层。

1. **修改积分或出题逻辑**时，从 `src/features/meme/service.ts` 开始。发题记录本题难度，答题时按该难度结算，切换难度只影响下一题。
2. **新增聊天指令**时，核对 `src/router.ts` 及 `src/response/meme/res.ts`。不属于本插件的消息要传给后续处理器。例如没有进行中的题目时，普通数字应放行。
3. **增加跨插件能力**时，在 `src/expose/meme.ts` 定义动作，复用玩法服务，核对 `src/expose/index.ts` 汇总入口，并同步动作清单、测试和接入文档。
4. **修改存储**时，保留现有路径和用户标识，验证旧库可以打开并继续写入。数据库重新打开后要重新准备 SQL 语句，避免引用已关闭连接。
5. **修改帮助或配置**时，同步 `config/default_config/`、管理页描述和玩家指南。不要把本机的用户配置复制进模板。

## 新增图片和按钮

在 `src/features/<功能>/cards` 编写 React 组件，用 `CardPage` 的 `scene` 选择配色和插画，正文按需使用 `Section`、`Avatar`、`Metrics`。排行榜使用 `Leaderboard`，在分页前计算全榜名次 `myRank` 和本人记录 `mine`，页内索引 `currentUserId` 仅用于高亮。组件注册在 `src/infrastructure/render/index.tsx`。响应层调用 `sendCard`，将渲染任务和操作一起交给发送层。

```ts
await sendCard({
  image: Pictures('luckRank', { data }),
  fallback: summary,
  buttons: [
    pageButtons('运势财富榜', data.currentPage, Math.ceil(data.playerSum / data.sliceNum)),
    [['今日运势', '今日运势'], ['祝福@', '祝福', 'input']],
  ],
});
```

- `image` 接受 Buffer、渲染 Promise 或异步函数。传入任务可让发送层处理渲染失败。`caption` 是图片成功时的说明，`fallback` 应保留关键信息。`plainHint` 可以为纯文本平台提供简短指令。
- 按钮由显示名、完整指令和可选的 `input` 组成。发送时 `buttonLayout` 会先统一为单个 `/` 前缀，再去重。帮助文案和示例使用 `/`，无前缀与 `#` 仅用于兼容输入。需补参数、消耗资源或确认的操作使用 `input`。所有指令仍通过路由和原权限校验。按钮按指令去重，最多五行、每行五个，超过 25 个由业务分页。
- 会过期的操作要在按钮中携带轮次或搜索标识，并在处理指令时校验。传入 `current` 可在渲染和上传后拦截过时回复。轮次只放在内存里，不写入旧数据库。
- QQ 图片、说明和原生键盘由同一个 Format 一次发送。上传失败时使用文字和按钮，平台明确拒绝组合时使用原图和文字指令。超时或回执不明时不重发。

## 构建和验证命令

| 命令 | 检查内容或产物 |
| --- | --- |
| `yarn typecheck` | 插件 TypeScript 类型检查 |
| `yarn lint`、`yarn check-format` | ESLint 与 Prettier 只读检查 |
| `yarn lint:fix`、`yarn format` | 自动修复和格式化，会修改文件 |
| `yarn test` | 类型检查、ESLint、构建插件，随后用 Node 测试运行器执行 `test/*.test.mjs` |
| `yarn test:render` | 追加 JSXP 帮助、设置、运势、排行、识梗、转图和模拟图库交互，需要 Chrome 或 Chromium |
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

## 发布独立素材

`master` 保留完整题目元数据、24 张原题图和静态签名。文件名沿用历史索引，题库顺序与玩家数据库中的题号对应。不要重排题库或把题号改成数组抽样后的下标。原始题图使用 .png 文件名，内容为 JPEG。发布工具直接读取二进制，不转换格式。

| 分支 | 源目录 | v1 内容 |
| --- | --- | --- |
| `materials-meme` | `public/apps/geng/question` | 0.png 到 509.png |
| `materials-luck` | `public/apps/luck/luckySign` | 与 luckySignName 文件名对应的 17 个 GIF |

每个分支只有 `materials.json` 和 `files/`。清单记录版本、文件名、字节数和 SHA-256。基础版清单随插件保存在 `public/materials.json`。清单以固定题号和签名为准，增加或移除题号时需要同步更新插件和测试。相同版本不能替换内容。更换图片无需发布业务代码，使用更高版本并保留文件名。

首次维护已存在的分支，先获取对应远端分支并建立同名本地跟踪分支。准备好完整原图目录后运行以下命令。示例假设本地和远端均为 v1，源目录直接包含图片。

```sh
git fetch origin materials-meme
git branch --track materials-meme origin/materials-meme
node scripts/material-pack.mjs meme 2 /path/to/originals
git diff --stat origin/materials-meme materials-meme
git push origin materials-meme
```

已有本地分支时跳过创建步骤，发布前核对本地和远端分支头一致。脚本只更新本地素材分支引用，不切换工作树。运势包将示例中的 meme 替换为 luck。勿在精简检出上省略完整原图目录。构建插件后用 `npm pack --dry-run --ignore-scripts` 确认只打入 24 张题图、零张签动画。若生成 release，按包文件清单导出，避免复制整个旧 public 目录。源仓库保留历史提交，需要减少首次传输时请单分支浅克隆。
