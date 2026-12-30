// 响应模块按需加载，卸载时同步使旧按钮、搜索请求和确认令牌失效。
const sessions = new Set<Map<string, unknown>>();
export function sessionMap<T>() {
  const records = new Map<string, T>();
  sessions.add(records);
  return records;
}
export function clearSessions() {
  for (const records of sessions) records.clear();
}
