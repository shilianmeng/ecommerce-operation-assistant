import { Package, Plus, Store as StoreIcon } from "lucide-react";
import Link from "next/link";

import { getCurrentUser, getProducts, getStores } from "@/lib/api";
import { parsePlatform, platformFilters, platformLabels, storeStatusLabels } from "@/lib/labels";
import { getAuthToken } from "@/lib/session";
import type { Product, Store } from "@/types";

type StoresPageProps = {
  searchParams?: Promise<{ platform?: string }>;
};

/** 店铺列表页：原首页「店铺视图」搬到这里，卡片上的筛选商品 / 店铺详情两个入口不变。 */
export default async function StoresPage({ searchParams }: StoresPageProps) {
  const query = searchParams ? await searchParams : {};
  const selectedPlatform = parsePlatform(query.platform);
  const [products, stores, token] = await Promise.all([getProducts(), getStores(), getAuthToken()]);
  const currentUser = token ? await getCurrentUser(token) : null;
  const canEdit = Boolean(currentUser?.permissions.can_edit);

  const productsByStore = countProductsByStore(products);
  const unboundProducts = products.filter((product) => product.store_id === null).length;
  const visibleStores = selectedPlatform === "all" ? stores : stores.filter((store) => store.platform === selectedPlatform);
  const activeStores = stores.filter((store) => store.status === "active").length;

  return (
    <div className="page-container">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-950">店铺</h1>
          <p className="mt-1 text-sm text-slate-500">
            {stores.length} 个店铺，{activeStores} 个启用中
          </p>
        </div>
        {canEdit ? (
          <Link href="/?drawer=store" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            新建店铺
          </Link>
        ) : null}
      </header>

      <div className="flex flex-wrap gap-2">
        {platformFilters.map((platform) => (
          <Link
            key={platform.value}
            href={platform.value === "all" ? "/stores" : `/stores?platform=${platform.value}`}
            className={`inline-flex h-8 items-center rounded-md border px-3 text-sm ${
              selectedPlatform === platform.value
                ? "border-indigo-600 bg-indigo-50 font-medium text-indigo-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {platform.label}
          </Link>
        ))}
      </div>

      {unboundProducts > 0 ? (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <Package className="h-5 w-5 text-amber-700" aria-hidden="true" />
          <p className="text-sm text-amber-900">
            <span className="font-semibold">{unboundProducts} 个商品未绑定店铺</span>，这些商品不会出现在按店铺筛选的结果里。
          </p>
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visibleStores.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500 md:col-span-2 xl:col-span-3">
            {stores.length === 0 ? "还没有店铺，先点右上角「新建店铺」。" : "当前平台下没有店铺。"}
          </div>
        ) : (
          visibleStores.map((store) => <StoreCard key={store.id} store={store} productCount={productsByStore.get(store.id) ?? 0} />)
        )}
      </div>
    </div>
  );
}

function StoreCard({ store, productCount }: { store: Store; productCount: number }) {
  const statusTone =
    store.status === "active" ? "bg-emerald-50 text-emerald-700" : store.status === "paused" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600";
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
            <StoreIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-950">{store.name}</p>
            <p className="mt-1 text-xs text-slate-500">{platformLabels[store.platform]}</p>
          </div>
        </div>
        <span className={`rounded px-2 py-0.5 text-xs font-medium ${statusTone}`}>{storeStatusLabels[store.status]}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-slate-500">商品数</p>
          <p className="mt-1 font-semibold text-slate-950">{productCount}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">负责人</p>
          <p className="mt-1 truncate font-semibold text-slate-950">{store.owner_name ?? "-"}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Link href={`/stores/${store.id}`} className="btn-primary">
          店铺详情
        </Link>
        <Link href={`/products?store=${store.id}`} className="btn-secondary">
          筛选商品
        </Link>
      </div>
    </div>
  );
}

function countProductsByStore(products: Product[]): Map<number, number> {
  return products.reduce((counts, product) => {
    if (product.store_id !== null) counts.set(product.store_id, (counts.get(product.store_id) ?? 0) + 1);
    return counts;
  }, new Map<number, number>());
}
