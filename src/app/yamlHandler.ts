import YAML from 'yaml';

export default class YamlHandler {
  document: ReturnType<typeof YAML.parseDocument>;
  constructor(text: string) {
    this.document = YAML.parseDocument(text);
    if (this.document.errors.length) throw this.document.errors[0];
  }
  get jsonData() {
    return this.document.toJSON();
  }
  set(keyPath: string, value: any) {
    this.document.setIn(keyPath.split('.'), value);
  }
  setDataRecursion(data, parentKeys) {
    if (Array.isArray(data)) {
      this.document.setIn(this.mapParentKeys(parentKeys), data);
    } else if (typeof data === 'object' && data !== null) {
      for (const k in data) {
        this.setDataRecursion(data[k], parentKeys.concat(k));
      }
    } else {
      parentKeys = this.mapParentKeys(parentKeys);
      this.document.setIn(parentKeys, data);
    }
  }

  // 将数字key转为number类型，防止出现引号
  mapParentKeys(parentKeys) {
    return parentKeys.map((k: string | number) => {
      if (typeof k == 'number') {
        k = String(k);
      }
      if (k.startsWith('INTEGER__')) {
        return Number.parseInt(k.replace('INTEGER__', ''));
      }
      return k;
    });
  }
}
