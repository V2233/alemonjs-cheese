import { Leaderboard } from "../../../shared/components/Leaderboard.js";
import React from "react";

// src/features/luck/cards/luck_rank.tsx
function entry(r) {
	return {
		people: [{
			name: r.nick || r.playerId,
			avatar: r.avatar
		}],
		score: r.debris,
		stars: r.isTested ? r.luckyStar : void 0
	};
}
function Rank({ data }) {
	return /* @__PURE__ */ React.createElement(Leaderboard, {
		kind: "luck",
		page: {
			...data,
			mine: data.mine && entry(data.mine),
			list: data.list.map(entry)
		}
	});
}

export { Rank as default };