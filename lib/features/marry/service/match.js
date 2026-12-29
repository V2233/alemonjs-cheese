import { createMarriage, findMarriageByUser, hasMarriage } from "./marriage.js";
import { getPartner } from "../utils/pair.js";

// src/features/marry/service/match.ts
function matchPartner(userId, members, marryAsFirst = true) {
	const current = findMarriageByUser(userId);
	if (current) return {
		status: "existing",
		partner: getPartner(current, userId)
	};
	const singles = members.filter((id) => id !== userId && !hasMarriage(id));
	if (!singles.length) return {
		status: "empty",
		partner: ""
	};
	const partner = singles[Math.floor(Math.random() * singles.length)];
	if (marryAsFirst) createMarriage(userId, partner);
	else createMarriage(partner, userId);
	return {
		status: "created",
		partner
	};
}

export { matchPartner };