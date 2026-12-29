import { Leaderboard } from "../../../shared/components/Leaderboard.js";
import React from "react";

// src/features/marry/cards/lover_rank.tsx
function entry(r) {
	return {
		people: [{
			name: r.nickA || r.spouseA,
			avatar: r.avatarA
		}, {
			name: r.nickB || r.spouseB,
			avatar: r.avatarB
		}],
		score: r.favor
	};
}
function LoverRank({ data }) {
	return /* @__PURE__ */ React.createElement(Leaderboard, {
		kind: "love",
		pages: data.pageSum,
		page: {
			...data,
			mine: data.mine && entry(data.mine),
			list: data.list.map(entry)
		}
	});
}

export { LoverRank as default };