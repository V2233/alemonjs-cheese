// src/app/sessions.ts
const sessions = /* @__PURE__ */ new Set();
function sessionMap() {
	const records = /* @__PURE__ */ new Map();
	sessions.add(records);
	return records;
}
function clearSessions() {
	for (const records of sessions) records.clear();
}

export { clearSessions, sessionMap };