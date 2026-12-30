// src/features/marry/ui/tips.ts
const relationship = [["我对象呢", "/我对象呢"], ["亲密排行", "/亲密排行"]];
const marriageButtons = [
	relationship,
	[[
		"娶群友",
		"/娶群友",
		"input"
	], [
		"嫁群友",
		"/嫁群友",
		"input"
	]],
	[
		[
			"抢群友",
			"/抢群友",
			"input"
		],
		[
			"强娶",
			"/强娶",
			"input"
		],
		[
			"强嫁",
			"/强嫁",
			"input"
		]
	],
	[[
		"老婆亲亲",
		"/老婆亲亲",
		"input"
	], [
		"闹离婚",
		"/闹离婚",
		"input"
	]]
];
function favorButtons(role) {
	return [
		...[
			["亲亲", "羞羞"],
			["买买", "做饭"],
			["打你"]
		].map((row) => row.map((action) => [
			role + action,
			"/" + role + action,
			"input"
		])),
		relationship,
		[["群友帮助", "/奶酪帮助 群友"], [
			"闹离婚",
			"/闹离婚",
			"input"
		]]
	];
}

export { favorButtons, marriageButtons };