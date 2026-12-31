import YAML from "yaml";

// src/app/yamlHandler.ts
var YamlHandler = class {
	document;
	constructor(text) {
		this.document = YAML.parseDocument(text);
		if (this.document.errors.length) throw this.document.errors[0];
	}
	get jsonData() {
		return this.document.toJSON();
	}
	set(keyPath, value) {
		this.document.setIn(keyPath.split("."), value);
	}
	setDataRecursion(data, parentKeys) {
		if (Array.isArray(data)) this.document.setIn(this.mapParentKeys(parentKeys), data);
		else if (typeof data === "object" && data !== null) for (const k in data) this.setDataRecursion(data[k], parentKeys.concat(k));
		else {
			parentKeys = this.mapParentKeys(parentKeys);
			this.document.setIn(parentKeys, data);
		}
	}
	mapParentKeys(parentKeys) {
		return parentKeys.map((k) => {
			if (typeof k == "number") k = String(k);
			if (k.startsWith("INTEGER__")) return Number.parseInt(k.replace("INTEGER__", ""));
			return k;
		});
	}
};

export { YamlHandler as default };