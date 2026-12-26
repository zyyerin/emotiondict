const key = 'emotiondict.favorites.v1';

export function discardOldDraft() {
  // 旧版会在每次键入时持久化草稿。升级后不再读取场景或保存输入状态。
  try { localStorage.removeItem('generationState'); } catch { /* 浏览模式仍可用 */ }
}

function isEntry(item) {
  return item && typeof item.id === 'string' && item.id.startsWith('local-') &&
    typeof item.name === 'string' && typeof item.pinyin === 'string' &&
    typeof item.explain === 'string' && (item.scene == null || typeof item.scene === 'string') &&
    Array.isArray(item.wordcloud) && item.wordcloud.every(word => typeof word === 'string') &&
    [item.valence, item.intensity, item.granularity, item.complexity].every(Number.isFinite) &&
    Number.isFinite(Date.parse(item.createdAt));
}

export function readCollection() {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(items) && items.every(isEntry)) return { items };
    throw new Error();
  } catch {
    return { items: [], error: '无法读取本机收藏，请检查浏览器存储设置。仍可浏览公开词条。' };
  }
}

function update(change) {
  const { items, error } = readCollection();
  if (error) throw new Error(error);
  const next = change(items);
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    throw new Error('无法更新收藏，请允许网站存储数据或释放浏览器空间后重试。');
  }
  return next;
}

export function addFavorite({ name, explain, pinyin, valence, intensity, complexity, granularity, wordcloud, scene }) {
  const item = {
    id: 'local-' + (crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-')), createdAt: new Date().toISOString(),
    name, explain, pinyin, valence, intensity, complexity, granularity, wordcloud,
    ...(scene ? { scene } : {})
  };
  if (!isEntry(item)) throw new Error('词条信息不完整，请重新生成。');
  update(items => [item, ...items]);
}

export function removeFavorite(id) {
  return update(items => items.filter(item => item.id !== id));
}
