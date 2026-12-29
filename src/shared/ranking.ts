export const chatRankSize = 8;
export function rankPage<T extends { playerId: string }>(
  rows: T[],
  userId: string,
  requested = 0,
  sliceNum = 25
) {
  const pageSum = Math.max(1, Math.ceil(rows.length / sliceNum));
  if (requested > pageSum) return { error: `超过页数啦，当前共 ${pageSum} 页哦~` } as const;
  const index = rows.findIndex((item) => item.playerId === userId);
  const currentPage = requested || Math.floor(Math.max(0, index) / sliceNum) + 1;
  const offset = (currentPage - 1) * sliceNum;
  return {
    data: {
      list: rows.slice(offset, offset + sliceNum),
      currentUserId: index >= offset && index < offset + sliceNum ? index - offset : -1,
      currentPage,
      sliceNum,
      playerSum: rows.length,
      mine: rows[index],
      myRank: index + 1,
    },
  } as const;
}

export function rankText(title: string, page: number, size: number, lines: string[]) {
  return [
    title + ' · 第 ' + page + ' 页',
    ...(lines.length ? lines.map((line, i) => (page - 1) * size + i + 1 + '. ' + line) : ['暂无排名']),
  ].join('\n');
}
