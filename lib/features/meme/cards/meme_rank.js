import { Leaderboard } from "../../../shared/components/Leaderboard.js";
import React from "react";

// src/features/meme/cards/meme_rank.tsx
function entry(r) {
	return {
		people: [{
			name: r.nick || r.playerId,
			avatar: r.avatar
		}],
		score: r.score
	};
}
function Rank({ data }) {
	return /* @__PURE__ */ React.createElement(Leaderboard, {
		kind: "meme",
		page: {
			...data,
			mine: data.mine && entry(data.mine),
			list: data.list.map(entry)
		}
	});
}

export { Rank as default };