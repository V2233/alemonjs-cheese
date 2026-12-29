// src/features/help/directory.ts
function helpDirectory(avatars) {
	return [
		[
			"运势",
			"每日运势",
			"抽签解签 · 历史趋势 · 碎片排行",
			"#36478c",
			"#82b5fb"
		],
		[
			"识梗",
			"看图识梗",
			"限时抢答 · 四档难度 · 懂王排行",
			"#993c24",
			"#ffb557"
		],
		[
			"群友",
			"群友互动",
			"娶群友 · 我对象呢 · 亲密排行",
			"#8d3159",
			"#ff98ac"
		],
		[
			"工具",
			"实用工具",
			avatars ? "奶酪设置 · 头像合成 · 排版转图" : "奶酪设置 · 排版转图 · 自定义帮助",
			"#7457c4",
			"#c3a8ff"
		],
		[
			"素材",
			"素材管理",
			"查看状态 · 安装更新 · 检查修复",
			"#118473",
			"#76d5bd"
		]
	].map(([name, title, desc, color, light]) => ({
		name,
		title,
		desc,
		color,
		light,
		command: "/奶酪帮助 " + name
	}));
}

export { helpDirectory };