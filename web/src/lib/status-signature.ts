/** 把一组“id + 状态”压成一个字符串；轮询时只比较它，变了才刷新整页。 */
export function statusSignature(items: Array<{ id: number; status: string }>, limit = 50): string {
  return [...items]
    .sort((a, b) => b.id - a.id)
    .slice(0, limit)
    .map((item) => `${item.id}:${item.status}`)
    .join(",");
}
