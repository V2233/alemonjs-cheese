// src/infrastructure/platform/buttonLayout.ts
function buttonLayout(groups) {
	const seen = /* @__PURE__ */ new Set();
	const labels = /* @__PURE__ */ new Set();
	const rows = [];
	for (const group of groups) {
		let row = [];
		let width = 0;
		for (const [name, raw, mode] of group) {
			const command = raw.trim();
			const data = command.startsWith("https://") ? command : "/" + command.replace(/^[#/]+/, "");
			if (!name.trim() || data === "/" || seen.has(data)) continue;
			seen.add(data);
			const chars = Array.from(name.trim());
			let label = chars.slice(0, 4).join("");
			for (let n = 2; labels.has(label); n++) label = chars.slice(0, 4 - String(n).length).join("") + n;
			labels.add(label);
			const size = Array.from(label).length;
			if (!row.length || row.length === 5 || width + size > 8) {
				row = [];
				rows.push(row);
				width = 0;
			}
			row.push([
				label,
				data,
				mode
			]);
			width += size;
		}
	}
	if (rows.length <= 5) return rows;
	const all = rows.flat();
	if (all.length > 25) throw new RangeError("按钮超过 25 个，请分页");
	const columns = Math.ceil(all.length / 5);
	return Array.from({ length: Math.ceil(all.length / columns) }, (_, i) => all.slice(i * columns, (i + 1) * columns));
}
function pageButtons(command, page, pages) {
	const row = [];
	if (page > 1) row.push(["上一页", command + (page - 1)]);
	if (pages > 1) row.push(["我的排名", command]);
	if (page < pages) row.push(["下一页", command + (page + 1)]);
	return row;
}
function numberButtons(count, command) {
	const rows = [];
	const columns = count <= 4 ? count : count === 6 ? 3 : 4;
	for (let i = 0; i < count; i++) {
		if (i % columns === 0) rows.push([]);
		rows.at(-1).push([String(i), command(i)]);
	}
	return rows;
}

export { buttonLayout, numberButtons, pageButtons };