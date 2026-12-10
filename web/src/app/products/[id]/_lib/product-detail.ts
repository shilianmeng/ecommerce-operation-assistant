import { parseApiDate } from "@/lib/api-date";
import type { AdExperiment, AdExperimentDashboard, AgentRun, Competitor, GeneratedAsset, GenerationJob, PerformanceRecord, ProductDetail, PromotionLink, Store } from "@/types";
import { absoluteMediaUrl, jobResultUrl, planList, planScenes, planText, planValue } from "@/lib/plan-content";

/* 商品详情页的纯函数、类型和常量（从 page.tsx 拆出）。 */

export { absoluteMediaUrl, jobResultUrl, planList, planScenes, planText, planValue };

/** 商品详情页支持的地址参数。 */
export type ProductDetailSearchParams = {
  assets?: string;
  experiment?: string;
  competitor?: string;
  competitor_import?: string;
  drawer?: string;
  edit?: string;
  product?: string;
  monitor?: string;
  count?: string;
  import?: string;
  inventory?: string;
  inventory_action?: string;
  links?: string;
  mapping?: string;
  notice?: string;
  notice_tone?: string;
  performance?: string;
  sku?: string;
  sku_id?: string;
  tab?: string;
};

/** 商品详情页传给各页签的公共数据。 */
export type ProductTabProps = {
  product: ProductDetail;
  adExperimentDashboard: AdExperimentDashboard | null;
  agentRuns: AgentRun[];
  stores: Store[];
  canEdit: boolean;
  resolvedSearchParams: ProductDetailSearchParams | undefined;
  storeName: string | null;
  overviewHref: string;
  activeTab: ProductTabKey;
};

export const platformLabels: Record<string, string> = {
  douyin: "抖音",
  taobao: "淘宝",
  tmall: "天猫",
  pinduoduo: "拼多多",
  jd: "京东",
  tiktok_shop: "TikTok",
  amazon: "Amazon",
  other: "其他",
};

export const productTabs = [
  { key: "overview", label: "商品&竞品" },
  { key: "agent", label: "运营 Agent" },
  { key: "diagnosis", label: "诊断" },
  { key: "main-images", label: "主图" },
  { key: "video", label: "视频" },
  { key: "assets", label: "素材库" },
  { key: "links", label: "链接" },
  { key: "ads", label: "投放" },
  { key: "jobs", label: "任务" },
  { key: "review", label: "复盘" },
] as const;

export type ProductTabKey = (typeof productTabs)[number]["key"];

/** resolve商品页签，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function resolveProductTab(tab: string | undefined): ProductTabKey {
  return productTabs.some((item) => item.key === tab) ? (tab as ProductTabKey) : "overview";
}

export type ProductWorkflowStep = {
  key: string;
  title: string;
  href: string;
  done: boolean;
  hint: string;
};

/** 构建商品工作流steps，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function buildProductWorkflowSteps(product: ProductDetail): ProductWorkflowStep[] {
  const hasSku = product.skus.length > 0;
  const hasInventory = product.skus.some((sku) => sku.inventory_item && sku.inventory_item.quantity > 0);
  const hasMainImagePlan = product.creative_plans.some((plan) => plan.type === "main_image");
  const hasVideoScript = product.creative_plans.some((plan) => plan.type === "video_script");
  const hasAsset = product.generated_assets.length > 0 || hasMainImagePlan || hasVideoScript;
  const hasAdPlan = product.ad_recommendations.length > 0 || product.ad_experiments.length > 0;
  const hasPerformance = product.performance_records.length > 0;

  return [
    {
      key: "profile",
      title: "建档/SKU",
      href: `/products/${product.id}?tab=overview`,
      done: Boolean(product.name && product.store_id && hasSku && hasInventory),
      hint: hasSku ? "SKU 和库存已开始维护" : "补 SKU、库存和平台映射",
    },
    {
      key: "competitor",
      title: "竞品",
      href: `/products/${product.id}?tab=overview`,
      done: product.competitors.length > 0,
      hint: product.competitors.length > 0 ? `${product.competitors.length} 个竞品样本` : "添加竞品或创建链接解析任务",
    },
    {
      key: "diagnosis",
      title: "诊断",
      href: `/products/${product.id}?tab=diagnosis`,
      done: product.diagnoses.length > 0,
      hint: product.diagnoses.length > 0 ? "已有诊断结果" : "生成商品运营诊断",
    },
    {
      key: "content",
      title: "素材",
      href: `/products/${product.id}?tab=main-images`,
      done: hasAsset,
      hint: hasAsset ? "已有主图/视频素材草稿" : "生成主图方案和视频脚本",
    },
    {
      key: "ads",
      title: "投放",
      href: `/products/${product.id}?tab=ads`,
      done: hasAdPlan,
      hint: hasAdPlan ? "已有建议或实验计划" : "生成投放建议并人工确认实验",
    },
    {
      key: "performance",
      title: "数据",
      href: `/products/${product.id}?tab=review`,
      done: hasPerformance,
      hint: hasPerformance ? `${product.performance_records.length} 条经营数据` : "回填经营数据",
    },
    {
      key: "review",
      title: "复盘",
      href: `/products/${product.id}?tab=review`,
      done: product.review_reports.length > 0,
      hint: product.review_reports.length > 0 ? "已有复盘报告" : "生成周期复盘",
    },
  ];
}

/** 构建投放工作流steps，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function buildAdWorkflowSteps(product: ProductDetail) {
  const hasAsset = product.generated_assets.length > 0 || product.creative_plans.length > 0;
  const hasLink = product.promotion_links.length > 0;
  const hasRecommendation = product.ad_recommendations.length > 0;
  const hasExperiment = product.ad_experiments.length > 0;
  const hasConfirmedExperiment = product.ad_experiments.some((experiment) => experiment.status !== "draft");
  const hasPerformance = product.performance_records.length > 0;
  const hasReview = product.review_reports.length > 0;

  return [
    {
      title: "素材建议",
      done: hasAsset,
      hint: hasAsset ? "已有素材或创意方案" : "先生成主图/视频素材",
      href: `/products/${product.id}?tab=assets`,
    },
    {
      title: "承接链接",
      done: hasLink,
      hint: hasLink ? `${product.promotion_links.length} 个链接可用` : "生成或添加推广链接",
      href: `/products/${product.id}?tab=links`,
    },
    {
      title: "实验计划",
      done: hasRecommendation || hasExperiment,
      hint: hasExperiment ? `${product.ad_experiments.length} 个实验` : "生成投放建议和实验",
      href: `/products/${product.id}?tab=ads`,
    },
    {
      title: "人工确认",
      done: hasConfirmedExperiment,
      hint: hasConfirmedExperiment ? "已有非草稿实验" : "投放前由人工确认",
      href: `/products/${product.id}?tab=ads`,
    },
    {
      title: "数据复盘",
      done: hasPerformance && hasReview,
      hint: hasPerformance ? "回填数据后生成复盘" : "回填曝光、点击和成交",
      href: `/products/${product.id}?tab=review`,
    },
  ];
}

/** 把投放实验状态状态映射为中文显示文本，保持页面口径一致。 */
export function adExperimentStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: "执行中",
    archived: "已归档",
    completed: "已完成",
    draft: "待确认",
    paused: "已暂停",
  };
  return labels[status] ?? status;
}

/** 把投放实验决策状态映射为中文显示文本，保持页面口径一致。 */
export function adExperimentDecisionLabel(decision: string): string {
  const labels: Record<string, string> = {
    keep: "继续观察",
    needs_data: "待回填",
    observe: "观察",
    pause: "建议暂停",
    scale: "可放量",
  };
  return labels[decision] ?? decision;
}

/** 格式化日期range，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatDateRange(start: string | null, end: string | null): string {
  if (!start && !end) {
    return "待回填周期";
  }
  if (start && end && start !== end) {
    return `${start} 至 ${end}`;
  }
  return start ?? end ?? "待回填周期";
}

/** 把推广链接type状态映射为中文显示文本，保持页面口径一致。 */
export function promotionLinkTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    activity: "活动页",
    affiliate: "达人/分销",
    landing: "承接页",
    tracking: "投放追踪",
  };
  return labels[type] ?? type;
}

export type CompetitorInsights = {
  averagePrice: number | null;
  completeness: number;
  cheaperCount: number;
  competitorCount: number;
  higherCount: number;
  maxPrice: number | null;
  minPrice: number | null;
  priceSampleCount: number;
  topSellingPoints: Array<{ count: number; name: string }>;
};

export type PerformanceSummary = {
  clicks: number;
  conversions: number;
  conversionRate: number | null;
  ctr: number | null;
  impressions: number;
  recordCount: number;
  revenue: number;
  roi: number | null;
  spend: number;
};

/** 最新任务，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function latestJob(
  jobs: GenerationJob[],
  creativePlanId: number,
  kind: GenerationJob["kind"],
): GenerationJob | undefined {
  return jobs.find((job) => job.creative_plan_id === creativePlanId && job.kind === kind);
}

export type AssetLibraryItem = {
  assetVersion: number;
  kind: "image" | "video";
  planId: number;
  title: string;
  model?: string;
  size?: string;
  duration?: number;
  rating?: number;
  tags: string[];
  note: string;
  status: string;
  url: string;
  usageContexts: string[];
};

/** 收集素材素材库，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function collectAssetLibrary(
  generatedAssets: GeneratedAsset[],
  creativePlans: Array<{ id: number; title: string; content: Record<string, unknown> }>,
): AssetLibraryItem[] {
  // 优先使用统一素材库；没有迁移数据时再兼容读取旧版 creative_plan.content 内的生成结果。
  if (generatedAssets.length > 0) {
    return generatedAssets.map((asset) => ({
      assetVersion: asset.asset_version ?? 1,
      duration: asset.duration ?? undefined,
      kind: asset.asset_type === "video" ? "video" : "image",
      model: asset.model ?? undefined,
      note: asset.note ?? "",
      planId: asset.creative_plan_id,
      rating: asset.rating ?? undefined,
      size: asset.size ?? undefined,
      status: asset.status ?? "",
      tags: asset.tags,
      title: asset.title ?? creativePlans.find((plan) => plan.id === asset.creative_plan_id)?.title ?? "生成素材",
      url: asset.url,
      usageContexts: asset.usage_contexts ?? [],
    }));
  }

  return collectAssetsFromCreativePlans(creativePlans);
}

/** 收集素材from创意plans，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function collectAssetsFromCreativePlans(
  creativePlans: Array<{ id: number; title: string; content: Record<string, unknown> }>,
): AssetLibraryItem[] {
  return creativePlans.flatMap((plan) => [
    ...generatedImages(plan.content).map((image) => ({
      kind: "image" as const,
      planId: plan.id,
      title: plan.title,
      ...image,
    })),
    ...generatedVideos(plan.content).map((video) => ({
      kind: "video" as const,
      planId: plan.id,
      title: plan.title,
      ...video,
    })),
  ]);
}

/** 内容objects，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
export function contentObjects(content: Record<string, unknown>, key: string): Record<string, unknown>[] {
  const value = content[key];
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object");
}

/** 内容列表，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
export function contentList(content: Record<string, unknown>, key: string): string[] {
  const value = content[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** 内容对象文本，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
export function contentObjectText(content: Record<string, unknown>, key: string): string {
  const value = content[key];
  return typeof value === "string" ? value : "";
}

/** 内容对象列表，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
export function contentObjectList(content: Record<string, unknown>, key: string): string[] {
  const value = content[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** 处理生成images交互，维护必要状态并把副作用交给受控路由或后端 API。 */
export function generatedImages(content: Record<string, unknown>): Array<{
  assetVersion: number;
  model?: string;
  size?: string;
  rating?: number;
  tags: string[];
  note: string;
  status: string;
  url: string;
  usageContexts: string[];
}> {
  // creative_plan.content 来自 AI/规则生成和人工编辑，读取时必须逐项收窄类型，避免坏数据打断页面。
  const value = content.generated_images;
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      assetVersion: typeof item.asset_version === "number" && item.asset_version > 0 ? item.asset_version : 1,
      model: typeof item.model === "string" ? item.model : undefined,
      size: typeof item.size === "string" ? item.size : undefined,
      rating: typeof item.rating === "number" ? item.rating : undefined,
      tags: Array.isArray(item.tags)
        ? item.tags.filter((tag): tag is string => typeof tag === "string")
        : [],
      note: typeof item.note === "string" ? item.note : "",
      status: typeof item.status === "string" ? item.status : "",
      url: typeof item.url === "string" ? item.url : "",
      usageContexts: Array.isArray(item.usage_contexts)
        ? item.usage_contexts.filter((context): context is string => typeof context === "string")
        : [],
    }))
    .filter((item) => item.url);
}

/** 处理生成videos交互，维护必要状态并把副作用交给受控路由或后端 API。 */
export function generatedVideos(content: Record<string, unknown>): Array<{
  assetVersion: number;
  model?: string;
  size?: string;
  duration?: number;
  rating?: number;
  tags: string[];
  note: string;
  status: string;
  url: string;
  usageContexts: string[];
}> {
  // 视频素材同样从结构化 content 中安全提取，缺失字段只影响展示，不影响页面整体渲染。
  const value = content.generated_videos;
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      assetVersion: typeof item.asset_version === "number" && item.asset_version > 0 ? item.asset_version : 1,
      model: typeof item.model === "string" ? item.model : undefined,
      size: typeof item.size === "string" ? item.size : undefined,
      duration: typeof item.duration === "number" ? item.duration : undefined,
      rating: typeof item.rating === "number" ? item.rating : undefined,
      tags: Array.isArray(item.tags)
        ? item.tags.filter((tag): tag is string => typeof tag === "string")
        : [],
      note: typeof item.note === "string" ? item.note : "",
      status: typeof item.status === "string" ? item.status : "",
      url: typeof item.url === "string" ? item.url : "",
      usageContexts: Array.isArray(item.usage_contexts)
        ? item.usage_contexts.filter((context): context is string => typeof context === "string")
        : [],
    }))
    .filter((item) => item.url);
}

/** 把素材状态状态映射为视觉样式，避免组件内散落条件分支。 */
export function assetStatusTone(status: string): string {
  const tones: Record<string, string> = {
    待评估: "bg-slate-100 text-slate-600",
    通过: "bg-emerald-50 text-emerald-700",
    弃用: "bg-rose-50 text-rose-700",
    复测: "bg-amber-50 text-amber-700",
  };
  return tones[status] ?? "bg-slate-100 text-slate-600";
}

/** 把投放建议确认状态映射为中文显示文本，保持页面口径一致。 */
export function adRecommendationConfirmationLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: "待人工确认",
    confirmed: "已人工确认",
    rejected: "暂不采纳",
  };
  return labels[status] ?? "待人工确认";
}

/** 把投放建议确认状态映射为视觉样式，避免组件内散落条件分支。 */
export function adRecommendationConfirmationTone(status: string): string {
  const tones: Record<string, string> = {
    pending: "bg-amber-100 text-amber-700",
    confirmed: "bg-emerald-100 text-emerald-700",
    rejected: "bg-slate-100 text-slate-600",
  };
  return tones[status] ?? "bg-amber-100 text-amber-700";
}

/** 短链推广链接URL，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
export function shortPromotionLinkUrl(shortCode: string | null): string | null {
  if (!shortCode) {
    return null;
  }
  return `${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000"}/api/v1/links/r/${shortCode}`;
}

/** 把创意方案状态映射为中文显示文本，保持页面口径一致。 */
export function creativePlanTitle(
  creativePlans: Array<{ id: number; title: string; type: string }>,
  creativePlanId: number | null,
): string {
  if (!creativePlanId) {
    return "未关联";
  }
  const plan = creativePlans.find((item) => item.id === creativePlanId);
  if (!plan) {
    return "未知素材";
  }
  return `${plan.type === "main_image" ? "主图" : "视频"} · ${plan.title}`;
}

/** 把推广链接状态映射为中文显示文本，保持页面口径一致。 */
export function promotionLinkTitle(promotionLinks: PromotionLink[], promotionLinkId: number | null): string {
  if (!promotionLinkId) {
    return "未关联";
  }
  const link = promotionLinks.find((item) => item.id === promotionLinkId);
  return link?.label ?? "未知链接";
}

/** 把投放实验状态映射为中文显示文本，保持页面口径一致。 */
export function adExperimentTitle(adExperiments: AdExperiment[], adExperimentId: number | null): string {
  if (!adExperimentId) {
    return "未关联";
  }
  const experiment = adExperiments.find((item) => item.id === adExperimentId);
  return experiment?.name ?? "未知实验";
}

/** 把生成素材状态映射为中文显示文本，保持页面口径一致。 */
export function generatedAssetTitle(assets: GeneratedAsset[], generatedAssetId: number | null): string {
  if (!generatedAssetId) {
    return "未关联";
  }
  const asset = assets.find((item) => item.id === generatedAssetId);
  if (!asset) {
    return "未知素材";
  }
  return `${asset.asset_type === "video" ? "视频" : "图片"} · ${asset.title || "生成素材"}`;
}

/** 构建推广链接归因，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function buildPromotionLinkAttribution(
  links: PromotionLink[],
  records: PerformanceRecord[],
): Array<{
  clicks: number;
  conversions: number;
  ctr: number | null;
  impressions: number;
  link: PromotionLink;
  recordCount: number;
  revenue: number;
  roi: number | null;
  spend: number;
}> {
  // 链接归因只汇总用户回填的经营记录和短链点击，不代表平台广告后台实时花费。
  return links
    .map((link) => {
      const linkedRecords = records.filter((record) => record.promotion_link_id === link.id);
      const summary = summarizePerformance(linkedRecords);

      return {
        clicks: summary.clicks,
        conversions: summary.conversions,
        ctr: summary.ctr,
        impressions: summary.impressions,
        link,
        recordCount: summary.recordCount,
        revenue: summary.revenue,
        roi: summary.roi,
        spend: summary.spend,
      };
    })
    .sort((a, b) => b.recordCount - a.recordCount || (b.roi ?? -1) - (a.roi ?? -1));
}

/** 构建素材归因，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function buildAssetAttribution(
  assets: GeneratedAsset[],
  records: PerformanceRecord[],
): Array<{
  asset: GeneratedAsset;
  clicks: number;
  conversions: number;
  ctr: number | null;
  impressions: number;
  recordCount: number;
  revenue: number;
  roi: number | null;
  spend: number;
}> {
  // 素材归因以 generated_asset_id 关联经营记录，帮助运营判断复测或弃用，不自动改素材状态。
  return assets
    .map((asset) => {
      const linkedRecords = records.filter((record) => record.generated_asset_id === asset.id);
      const summary = summarizePerformance(linkedRecords);

      return {
        asset,
        clicks: summary.clicks,
        conversions: summary.conversions,
        ctr: summary.ctr,
        impressions: summary.impressions,
        recordCount: summary.recordCount,
        revenue: summary.revenue,
        roi: summary.roi,
        spend: summary.spend,
      };
    })
    .sort((a, b) => b.recordCount - a.recordCount || (b.roi ?? -1) - (a.roi ?? -1));
}

/** 最佳素材建议，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function bestAssetRecommendation(assets: GeneratedAsset[], records: PerformanceRecord[]) {
  return buildAssetAttribution(assets, records)
    .filter((row) => row.recordCount > 0)
    .sort((a, b) => {
      const roiDiff = (b.roi ?? -1) - (a.roi ?? -1);
      if (roiDiff !== 0) {
        return roiDiff;
      }
      return (b.ctr ?? -1) - (a.ctr ?? -1);
    })[0];
}

/** 素材scaleaction，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
export function assetScaleAction(row: NonNullable<ReturnType<typeof bestAssetRecommendation>>): string {
  const roi = row.roi ?? 0;
  const ctr = row.ctr ?? 0;

  if (roi >= 3 && ctr >= 0.05) {
    return "ROI 和 CTR 都表现较好，建议下一轮保留该素材结构，小幅提高预算，并复制同结构的不同卖点版本继续测试。";
  }
  if (roi >= 2) {
    return "ROI 有放量潜力，但还需要观察点击稳定性。建议先保持预算或小幅加预算，同时补 1-2 个相似素材做对照。";
  }
  if (ctr >= 0.05) {
    return "点击表现不错但 ROI 还不够稳，建议检查承接页、价格权益和人群匹配，再决定是否放量。";
  }
  return "当前样本还不足以直接放量，建议继续小预算测试，优先优化首屏卖点和画面识别度。";
}

/** 构建竞品洞察，从现有业务数据推导稳定的页面展示模型，不在渲染阶段修改源数据。 */
export function buildCompetitorInsights(competitors: Competitor[], productPrice: string | null): CompetitorInsights {
  // 竞品洞察只基于已录入/解析字段做轻量提示，缺样本时不推断市场真实价格带。
  const prices = competitors
    .map((competitor) => Number(competitor.price))
    .filter((price) => Number.isFinite(price) && price > 0);
  const currentPrice = Number(productPrice);
  const hasCurrentPrice = Number.isFinite(currentPrice) && currentPrice > 0;
  const pointCounts = new Map<string, number>();
  let completenessScore = 0;

  competitors.forEach((competitor) => {
    if (competitor.url) {
      completenessScore += 1;
    }
    if (competitor.price) {
      completenessScore += 1;
    }
    if (competitor.title) {
      completenessScore += 1;
    }
    if (competitor.selling_points.length > 0) {
      completenessScore += 1;
    }

    competitor.selling_points.forEach((point) => {
      pointCounts.set(point, (pointCounts.get(point) ?? 0) + 1);
    });
  });

  return {
    averagePrice:
      prices.length > 0 ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null,
    cheaperCount: hasCurrentPrice ? prices.filter((price) => price < currentPrice).length : 0,
    competitorCount: competitors.length,
    completeness:
      competitors.length > 0 ? Math.round((completenessScore / (competitors.length * 4)) * 100) : 0,
    higherCount: hasCurrentPrice ? prices.filter((price) => price > currentPrice).length : 0,
    maxPrice: prices.length > 0 ? Math.max(...prices) : null,
    minPrice: prices.length > 0 ? Math.min(...prices) : null,
    priceSampleCount: prices.length,
    topSellingPoints: [...pointCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))
      .slice(0, 8)
      .map(([name, count]) => ({ count, name })),
  };
}

/** summarize经营数据，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
export function summarizePerformance(records: PerformanceRecord[]): PerformanceSummary {
  // 前端汇总用于看板展示，权威入库计算仍在后端；这里不写回任何实验或复盘状态。
  const summary = records.reduce(
    (accumulator, record) => {
      const impressions = record.impressions ?? 0;
      const clicks = record.clicks ?? 0;
      const conversions = record.conversions ?? 0;
      const spend = numberValue(record.spend);
      const revenue = numberValue(record.revenue);

      return {
        clicks: accumulator.clicks + clicks,
        conversions: accumulator.conversions + conversions,
        impressions: accumulator.impressions + impressions,
        recordCount: accumulator.recordCount + 1,
        revenue: accumulator.revenue + revenue,
        spend: accumulator.spend + spend,
      };
    },
    {
      clicks: 0,
      conversions: 0,
      impressions: 0,
      recordCount: 0,
      revenue: 0,
      spend: 0,
    },
  );

  return {
    ...summary,
    conversionRate: summary.clicks > 0 ? summary.conversions / summary.clicks : null,
    ctr: summary.impressions > 0 ? summary.clicks / summary.impressions : null,
    roi: summary.spend > 0 ? summary.revenue / summary.spend : null,
  };
}

/** 数值值，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
export function numberValue(value: string | null): number {
  if (!value) {
    return 0;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

/** 格式化percent，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatPercent(value: string | null): string {
  if (!value) {
    return "-";
  }
  const number = Number(value);
  return Number.isFinite(number) ? `${(number * 100).toFixed(2)}%` : "-";
}

/** 格式化小数，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatDecimal(value: string | null): string {
  if (!value) {
    return "-";
  }
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : "-";
}

/** 格式化金额，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatMoney(value: string | null): string {
  if (!value) {
    return "-";
  }
  const number = Number(value);
  return Number.isFinite(number) ? `¥${number.toFixed(2)}` : "-";
}

/** 格式化整数，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatInteger(value: number): string {
  return new Intl.NumberFormat("zh-CN").format(value);
}

/** 格式化日期time，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parseApiDate(value));
}

/** 格式化数值percent，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatNumberPercent(value: number | null): string {
  return value === null ? "-" : `${(value * 100).toFixed(2)}%`;
}

/** 格式化数值小数，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatNumberDecimal(value: number | null): string {
  return value === null ? "-" : value.toFixed(2);
}

/** 格式化数值金额，统一空值、本地化和页面展示规则，避免各组件重复格式化。 */
export function formatNumberMoney(value: number): string {
  return `¥${value.toFixed(2)}`;
}
