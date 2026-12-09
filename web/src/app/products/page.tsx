import { Plus } from "lucide-react";
import Link from "next/link";

import { ProductPool } from "@/components/workbench/product-pool";
import { getCurrentUser, getProducts, getStores } from "@/lib/api";
import { parsePlatform, parseStoreId } from "@/lib/labels";
import { getAuthToken } from "@/lib/session";

type ProductsPageProps = {
  searchParams?: Promise<{ platform?: string; store?: string }>;
};

/** 商品列表页：与首页同一个商品池，单独占一页方便从左侧导航直达。新建仍走首页抽屉（原创建路由重定向回首页）。 */
export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const query = searchParams ? await searchParams : {};
  const [products, stores, token] = await Promise.all([getProducts(), getStores(), getAuthToken()]);
  const currentUser = token ? await getCurrentUser(token) : null;
  const canEdit = Boolean(currentUser?.permissions.can_edit);

  return (
    <div className="page-container">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-950">商品</h1>
          <p className="mt-1 text-sm text-slate-500">按平台和店铺筛选，点「进入」到单品运营页</p>
        </div>
        {canEdit ? (
          <Link href="/?drawer=product" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            新建商品
          </Link>
        ) : null}
      </header>
      <ProductPool
        basePath="/products"
        products={products}
        stores={stores}
        selectedPlatform={parsePlatform(query.platform)}
        selectedStoreId={parseStoreId(query.store)}
      />
    </div>
  );
}
