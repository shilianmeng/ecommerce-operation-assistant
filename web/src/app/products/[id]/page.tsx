import { notFound, redirect } from "next/navigation";

import { AgentRunPanel } from "@/components/agent-run-panel";
import { CompetitorCreateForm } from "@/components/competitor-create-form";
import { CompetitorUrlImportForm } from "@/components/competitor-url-import-form";
import { GenerationJobAutoRefresh } from "@/components/generation-job-auto-refresh";
import { ProductEditForm } from "@/components/product-edit-form";
import { ProductStageHeader } from "@/components/product/product-stage-header";
import { SkuCreateForm } from "@/components/sku-inventory-forms";
import { Drawer } from "@/components/ui/drawer";
import { Notice } from "@/components/ui/notice";
import { ResultNotice } from "@/components/ui/result-notice";
import { getAdExperimentDashboard, getAgentRuns, getCurrentUser, getProduct, getStores } from "@/lib/api";
import { loginPath } from "@/lib/bff";
import { getAuthToken } from "@/lib/session";
import { statusSignature } from "@/lib/status-signature";

import { GenerationJobSummary } from "./_components/jobs";
import { AdsTab } from "./_components/tabs/ads-tab";
import { AssetsTab } from "./_components/tabs/assets-tab";
import { DiagnosisTab } from "./_components/tabs/diagnosis-tab";
import { JobsTab } from "./_components/tabs/jobs-tab";
import { LinksTab } from "./_components/tabs/links-tab";
import { MainImagesTab } from "./_components/tabs/main-images-tab";
import { OverviewTab } from "./_components/tabs/overview-tab";
import { ReviewTab } from "./_components/tabs/review-tab";
import { VideoTab } from "./_components/tabs/video-tab";
import { buildProductWorkflowSteps, platformLabels, resolveProductTab } from "./_lib/product-detail";
import type { ProductDetailSearchParams, ProductTabProps } from "./_lib/product-detail";

type ProductDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<ProductDetailSearchParams>;
};

/** 渲染商品页面；在服务端加载业务数据，并把交互交给对应表单或客户端组件。 */
export default async function ProductDetailPage({ params, searchParams }: ProductDetailPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const activeTab = resolveProductTab(resolvedSearchParams?.tab);
  const token = await getAuthToken();
  // 只拉当前页签用得到的数据：投放看板只给“投放”，Agent 运行记录只给“运营 Agent”，店铺列表只给“商品&竞品”。
  const [product, adExperimentDashboard, agentRuns, stores, currentUser] = await Promise.all([
    getProduct(id),
    activeTab === "ads" ? getAdExperimentDashboard(id) : Promise.resolve(null),
    activeTab === "agent" ? getAgentRuns(id) : Promise.resolve([]),
    activeTab === "overview" ? getStores() : Promise.resolve([]),
    token ? getCurrentUser(token) : Promise.resolve(null),
  ]);

  // 没登录或登录过期时后端返回 401，getProduct 拿到 null；这时去登录页并记住当前地址，而不是显示 404。
  if (!token || !currentUser) {
    const query = new URLSearchParams(
      Object.entries(resolvedSearchParams ?? {}).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    ).toString();
    redirect(loginPath(`/products/${id}${query ? `?${query}` : ""}`));
  }

  if (!product) {
    notFound();
  }

  const workflowSteps = buildProductWorkflowSteps(product);

  const hasActiveGenerationJobs = product.generation_jobs.some((job) =>
    ["pending", "running"].includes(job.status),
  );
  // canEdit 只控制前端写操作入口展示；真实鉴权仍由后端 API 权限依赖兜底。
  const canEdit = Boolean(currentUser?.permissions.can_edit);

  const storeName = product.store_id ? stores.find((store) => store.id === product.store_id)?.name ?? null : null;
  const activeJobCount = product.generation_jobs.filter((job) => ["pending", "running"].includes(job.status)).length;
  const overviewHref = `/products/${product.id}?tab=overview`;
  const drawer = resolvedSearchParams?.drawer;
  // 抽屉只由 URL 打开：点按钮带 ?drawer=，或原路由带回的 failed 参数；成功重定向不带这些参数，抽屉不会再弹出。
  const editDrawerOpen = canEdit && activeTab === "overview" && (drawer === "edit" || resolvedSearchParams?.product === "failed");
  const skuDrawerOpen = canEdit && activeTab === "overview" && (drawer === "sku" || resolvedSearchParams?.sku === "failed");
  const competitorUrlDrawerOpen =
    canEdit && activeTab === "overview" && (drawer === "competitor-url" || resolvedSearchParams?.competitor_import === "failed");
  const competitorDrawerOpen = canEdit && activeTab === "overview" && (drawer === "competitor" || resolvedSearchParams?.competitor === "failed");

  const tabProps: ProductTabProps = {
    product,
    adExperimentDashboard,
    agentRuns,
    stores,
    canEdit,
    resolvedSearchParams,
    storeName,
    overviewHref,
    activeTab,
  };

  return (
    <div className="flex flex-col">
      <GenerationJobAutoRefresh
        productId={product.id}
        active={hasActiveGenerationJobs}
        initialSignature={statusSignature(product.generation_jobs)}
      />
      <ProductStageHeader
        productId={product.id}
        name={product.name}
        meta={`${platformLabels[product.platform]} · ${product.category ?? "未分类"} · ${product.price ? `¥${product.price}` : "未定价"} · 竞品 ${product.competitors.length} · 方案 ${product.creative_plans.length}`}
        sellingPoints={product.selling_points}
        activeTab={activeTab}
        steps={workflowSteps}
        activeJobCount={activeJobCount}
      />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-6">
        {!canEdit ? (
          <Notice tone="warning">当前账号为只读权限，生成、保存、取消、重试和导入等写操作按钮已隐藏。</Notice>
        ) : null}
        <ResultNotice
          message={resolvedSearchParams?.notice}
          tone={resolvedSearchParams?.notice_tone}
          dismissHref={`/products/${product.id}?tab=${activeTab}`}
        />
        <GenerationJobSummary
          activeTab={activeTab}
          canEdit={canEdit}
          jobs={product.generation_jobs
            .filter((job) => ["pending", "running", "failed"].includes(job.status))
            .slice(0, 5)}
          productId={product.id}
        />

        {activeTab === "agent" ? (
          <AgentRunPanel productId={product.id} initialRuns={agentRuns} canEdit={canEdit} />
        ) : null}

        {activeTab === "overview" ? <OverviewTab {...tabProps} /> : null}

        {activeTab === "diagnosis" ? <DiagnosisTab {...tabProps} /> : null}

        {activeTab === "review" ? <ReviewTab {...tabProps} /> : null}

        {activeTab === "links" ? <LinksTab {...tabProps} /> : null}

        {activeTab === "ads" ? <AdsTab {...tabProps} /> : null}

        {activeTab === "assets" ? <AssetsTab {...tabProps} /> : null}

        {activeTab === "jobs" ? <JobsTab {...tabProps} /> : null}

        {activeTab === "video" ? <VideoTab {...tabProps} /> : null}

        {activeTab === "main-images" ? <MainImagesTab {...tabProps} /> : null}
      </div>

      <Drawer open={editDrawerOpen} title="编辑商品信息" description="调整基础信息后，再重新生成诊断和素材方向" closeHref={overviewHref}
        error={resolvedSearchParams?.product === "failed" ? "商品信息保存失败，请检查必填项和价格格式。" : null}>
          <ProductEditForm product={product} stores={stores} canEdit={canEdit} />
      </Drawer>
      <Drawer open={skuDrawerOpen} title="新建 SKU" description="补齐规格、库存和预警线" closeHref={overviewHref}
        error={resolvedSearchParams?.sku === "failed" ? "SKU 没有创建成功，请检查编码是否重复、价格和库存格式。" : null}>
        <SkuCreateForm productId={product.id} canEdit={canEdit} />
      </Drawer>
      <Drawer open={competitorUrlDrawerOpen} title="链接解析竞品" description="提交公开商品页，后台解析标题、价格、主图和卖点关键词" closeHref={overviewHref}
        error={resolvedSearchParams?.competitor_import === "failed" ? "竞品链接解析失败。可换一个公开商品页，或改用手动添加。" : null}>
        <CompetitorUrlImportForm productId={product.id} canEdit={canEdit} />
      </Drawer>
      <Drawer open={competitorDrawerOpen} title="手动添加竞品" description="先录入 3-10 个竞品，后面用于 AI 对比分析" closeHref={overviewHref}
        error={resolvedSearchParams?.competitor === "failed" ? "竞品保存失败，请检查名称、链接和价格格式。" : null}>
        <CompetitorCreateForm productId={product.id} canEdit={canEdit} />
      </Drawer>
    </div>
  );
}
