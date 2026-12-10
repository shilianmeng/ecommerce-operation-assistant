import { Database, Download, Plus, Store as StoreIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ProductCreateForm } from "@/components/product-create-form";
import { StoreCreateForm } from "@/components/store-create-form";
import { Drawer } from "@/components/ui/drawer";
import { Notice } from "@/components/ui/notice";
import { PendingPanel } from "@/components/workbench/pending-panel";
import { ProductPool } from "@/components/workbench/product-pool";
import { getCurrentUser, getProducts, getStores } from "@/lib/api";
import { parsePlatform, parseStoreId, withQuery } from "@/lib/labels";
import { getAuthToken } from "@/lib/session";

type HomeProps = {
  searchParams?: Promise<{ platform?: string; store?: string; demo?: string; create?: string; drawer?: string }>;
};

/**
 * 工作台首页：顶部「待处理」，下面是带筛选栏的商品池。
 * 新建店铺 / 新建商品放在右侧抽屉（?drawer=store|product），表单仍提交到原路由；
 * 成功后重定向回 /?store=created 或 /?create=created，抽屉不再打开；失败时按原有 failed 参数重新打开并提示。
 */
export default async function Home({ searchParams }: HomeProps) {
  const query = searchParams ? await searchParams : {};
  const selectedPlatform = parsePlatform(query.platform);
  const selectedStoreId = parseStoreId(query.store);
  const [products, stores, token] = await Promise.all([getProducts(), getStores(), getAuthToken()]);
  const currentUser = token ? await getCurrentUser(token) : null;
  const canEdit = Boolean(currentUser?.permissions.can_edit);

  // 抽屉开关只看 URL；关闭链接保留当前筛选。
  const filterParams = { platform: selectedPlatform === "all" ? null : selectedPlatform, store: selectedStoreId };
  const closeHref = withQuery("/", filterParams);
  const storeDrawerOpen = canEdit && (query.drawer === "store" || query.store === "failed");
  const productDrawerOpen = canEdit && (query.drawer === "product" || query.create === "failed");

  return (
    <div className="page-container">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-950">工作台</h1>
          <p className="mt-1 text-sm text-slate-500">
            {stores.length} 个店铺 · {products.length} 个商品，先处理下面的待办，再进入商品做运营
          </p>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Link href={withQuery("/", { ...filterParams, drawer: "product" })} scroll={false} className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              新建商品
            </Link>
            <Link href={withQuery("/", { ...filterParams, drawer: "store" })} scroll={false} className="btn-secondary">
              <StoreIcon className="h-4 w-4" aria-hidden="true" />
              新建店铺
            </Link>
          </div>
        ) : null}
      </header>

      <div className="flex flex-col gap-2 empty:hidden">
        {query.store === "created" ? <Notice tone="success">店铺已创建，可以在「店铺」页查看，或继续新建商品绑定到它。</Notice> : null}
        {query.create === "created" ? <Notice tone="success">商品已创建，已出现在下方商品池里。</Notice> : null}
        {query.demo === "created" ? <Notice tone="success">演示数据已准备好。</Notice> : null}
        {query.demo === "unavailable" ? <Notice tone="warning">演示数据功能后端还没有接入，请用「新建店铺」「新建商品」或导入中心准备数据。</Notice> : null}
        {query.demo === "forbidden" ? <Notice tone="error">演示数据创建失败，请确认已登录且当前账号有编辑权限。</Notice> : null}
        {query.demo === "failed" ? <Notice tone="error">演示数据创建失败，请稍后重试。</Notice> : null}
        {!canEdit ? <Notice tone="warning">当前账号为只读权限，只能查看数据，不能创建或导入。</Notice> : null}
      </div>

      <Suspense fallback={<p className="text-sm text-slate-500" role="status">正在整理待办…</p>}>
        <PendingPanel products={products} canEdit={canEdit} />
      </Suspense>

      <ProductPool
        basePath="/"
        products={products}
        stores={stores}
        selectedPlatform={selectedPlatform}
        selectedStoreId={selectedStoreId}
      />

      <section className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">演示数据和导入模板</h2>
          <p className="mt-1 text-sm text-slate-500">用演示数据快速跑通店铺、库存、投放实验和复盘链路，或下载绩效数据导入模板。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <form action="/workspace/demo-data" method="post">
              <button type="submit" className="btn-secondary">
                <Database className="h-4 w-4" aria-hidden="true" />
                生成演示数据
              </button>
            </form>
          ) : null}
          <Link href="/workspace/templates/performance-records" className="btn-secondary">
            <Download className="h-4 w-4" aria-hidden="true" />
            下载导入模板
          </Link>
        </div>
      </section>

      <Drawer
        open={storeDrawerOpen}
        title="新建店铺"
        description="为多平台商品、SKU 和库存建立归属"
        closeHref={closeHref}
        error={query.store === "failed" ? "店铺没有创建成功，请检查名称和平台后重试。" : null}
      >
        <StoreCreateForm />
      </Drawer>
      <Drawer
        open={productDrawerOpen}
        title="新建商品"
        description="建好后进入商品页补竞品、出素材、做投放"
        closeHref={closeHref}
        error={query.create === "failed" ? "商品没有创建成功，请检查必填项后重试。" : null}
      >
        <ProductCreateForm stores={stores} />
      </Drawer>
    </div>
  );
}
