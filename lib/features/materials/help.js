// src/features/materials/help.ts
const materialHelp = [
	{
		title: "查看素材",
		rows: [[
			"奶酪素材",
			"查看安装状态和操作按钮",
			"也可发送「/奶酪素材状态」"
		], [
			"奶酪缺失素材",
			"查看最近 20 条缺失记录",
			""
		]]
	},
	{
		title: "安装与维护",
		rows: [
			[
				"奶酪安装素材",
				"下载指定素材包",
				"识梗 / 运势 / 全部"
			],
			[
				"奶酪更新素材",
				"更新已安装的包",
				"识梗 / 运势 / 全部"
			],
			[
				"奶酪检查素材",
				"校验本地文件",
				"识梗 / 运势 / 全部"
			],
			[
				"奶酪修复素材",
				"修复损坏的包",
				"识梗 / 运势 / 全部"
			]
		]
	},
	{
		title: "清理与卸载",
		rows: [
			[
				"奶酪卸载素材",
				"移除指定的受管包",
				"识梗 / 运势"
			],
			[
				"奶酪清理缓存",
				"清理动态图片，保留素材包",
				""
			],
			[
				"奶酪确认素材操作",
				"在原会话内发送完整确认指令",
				"<确认码>"
			],
			[
				"奶酪取消素材操作",
				"核对当前操作后确认取消",
				""
			]
		]
	}
];
const materialUsage = "示例「/奶酪安装素材 识梗」。安装和卸载须选一项，更新、检查、修复默认全部。";
const materialConfirm = "卸载和清缓存需在 60 秒内确认。确认码由机器人提供。";
const materialHelpText = materialHelp.map(({ title, rows }, i) => [
	title,
	...rows.map(([cmd, desc, args]) => ["/" + cmd, args].filter(Boolean).join(" ") + "\n" + desc),
	[
		null,
		materialUsage,
		materialConfirm
	][i]
].filter(Boolean).join("\n")).join("\n\n");

export { materialConfirm, materialHelp, materialHelpText, materialUsage };