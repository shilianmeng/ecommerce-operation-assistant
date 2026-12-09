import type { Platform, Store } from "@/types";

export const platformLabels: Record<Platform, string> = {
  douyin: "抖音",
  taobao: "淘宝",
  tmall: "天猫",
  pinduoduo: "拼多多",
  jd: "京东",
  tiktok_shop: "TikTok",
  amazon: "Amazon",
  other: "其他",
};

export const platformFilters: Array<{ value: "all" | Platform; label: string }> = [
  { value: "all", label: "全部平台" },
  { value: "douyin", label: "抖音" },
  { value: "taobao", label: "淘宝" },
  { value: "tmall", label: "天猫" },
  { value: "pinduoduo", label: "拼多多" },
  { value: "jd", label: "京东" },
];

export const storeStatusLabels: Record<Store["status"], string> = {
  active: "启用",
  paused: "暂停",
  closed: "关闭",
};

/** 解析平台筛选参数：白名单校验，避免无效平台值影响服务端渲染结果。 */
export function parsePlatform(value: string | undefined): "all" | Platform {
  if (!value || value === "all") return "all";
  return Object.hasOwn(platformLabels, value) ? (value as Platform) : "all";
}

/** 解析店铺 ID 筛选参数；非正整数（例如 store=created）一律视为未筛选。 */
export function parseStoreId(value: string | undefined): number | null {
  if (!value) return null;
  const storeId = Number(value);
  return Number.isInteger(storeId) && storeId > 0 ? storeId : null;
}

/** 拼接查询参数，值为空的键会被去掉。 */
export function withQuery(path: string, params: Record<string, string | number | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
