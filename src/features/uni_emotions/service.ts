import { pluginInfo } from '@src/package';
import { join } from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const maskDataPath = join(pluginInfo.DATA_PATH, 'maskDB.json');
if (!existsSync(maskDataPath)) writeFileSync(maskDataPath, JSON.stringify([]), 'utf-8');

export let pngsList: Array<any> = JSON.parse(readFileSync(maskDataPath, 'utf8'));

/**
 * 获取png列表
 */
export const reqPngList = async (keyword = '星星', pageNo = 0, pageSize = 10) => {
  const url = 'https://api.soutushenqi.com/api/v1/avoid_cut/list';

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
  };

  const params = new URLSearchParams({
    product_id: '53',
    version_code: '1353',
    loose: 'false',
    page: '' + pageNo,
    page_size: '' + pageSize,
    search_word: keyword,
    scene_type: '13',
    sort_type: '-1',
    is_large_scale: '-1',
    sign: 'C2BF293219CCE23A63E24CBFC4BCEF40',
  });

  const res = await fetch(url, {
    method: 'POST',
    headers: headers,
    body: params.toString(),
  });

  const result = await res.json();

  return result.code == 200 && Array.isArray(result.data) ? result.data : [];
};

// 仅在调用方确认结果仍属于最新搜索后更新旧版索引。
export function savePngList(list: typeof pngsList) {
  pngsList = list;
  writeFileSync(maskDataPath, JSON.stringify(pngsList), 'utf8');
}

export async function cacheMask(buffer: Buffer) {
  return 'data:image/png;base64,' + buffer.toString('base64');
}
