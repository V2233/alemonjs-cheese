import hljs from "highlight.js";
import { marked } from "marked";
import { render, renderPng } from "sebastianjs";

// src/features/markdown/service.ts
async function toMarkdown(text) {
	const renderer = new marked.Renderer();
	const diagrams = /* @__PURE__ */ new Map();
	renderer.code = ({ text, lang }) => {
		const diagram = lang === "mermaid" && diagrams.get(text);
		if (diagram) return diagram;
		return "<pre><code class=\"hljs\">" + hljs.highlightAuto(text).value + "</code></pre>";
	};
	return marked.parse(text, {
		renderer,
		gfm: true,
		breaks: true,
		async: true,
		async walkTokens(token) {
			if (token.type !== "code" || token.lang !== "mermaid") return;
			try {
				const svg = await toMermaid(token.text, "svg");
				diagrams.set(token.text, "<img alt=\"流程图\" style=\"max-width:100%;height:auto\" src=\"data:image/svg+xml;base64," + Buffer.from(svg).toString("base64") + "\">");
			} catch {}
		}
	});
}
async function toMermaid(text, outFormat) {
	if (outFormat == "svg") return await render(text, {
		theme: "white",
		themeVariables: { primaryColor: "#3366ff" },
		themeCSS: ".node rect{ rx:4; ry:4 }",
		width: 800,
		height: 600
	});
	else {
		const { data } = await renderPng(text, {
			scale: 2,
			background: "white"
		});
		return data;
	}
}
function mermaid2Md(text) {
	return `\`\`\`mermaid\n${text}\n\`\`\``;
}

export { mermaid2Md, toMarkdown, toMermaid };