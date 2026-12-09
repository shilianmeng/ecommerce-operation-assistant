import { AlertTriangle, ClipboardCheck, Link2, Megaphone, PackageOpen, Store as StoreIcon, Tags } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AgentApiError, getAgentApprovals, getStoreInventorySummary } from "@/lib/api";
import { getActiveWorkspaceId } from "@/lib/session";
import type { Product, Store } from "@/types";

type PendingLink = { label: string; href: string };

/**
 * 首页「待处理」：只用已有数据和已有接口推导，不新增规则。
 * 商品类的三项和「可做投放」来自商品列表（与原工作流卡片同一套判断）；
 * 低库存按店铺循环调用现有库存汇总接口、待审批读现有审批接口，两者都独立异步加载，不拖住商品表。
 */
export function PendingPanel({ products, stores, canEdit }: { products: Product[]; stores: Store[]; canEdit: boolean }) {
  const unbound = products.filter((product) => product.store_id === null);
  const missingPlatformId = products.filter((product) => !product.external_product_id);
  const missingSellingPoints = products.filter((product) => product.selling_points.length === 0);
  const readyForAds = products.filter((product) => product.store_id !== null && product.selling_points.length > 0);

  return (
    <section aria-labelledby="pending-title">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="pending-title" className="text-base font-semibold text-slate-950">
          待处理
        </h2>
        <p className="text-xs text-slate-500">点名字直接进入对应位置处理</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <PendingCard
          icon={StoreIcon}
          title="待绑店铺"
          count={unbound.length}
          emptyText="商品都已绑定店铺"
          links={unbound.map((product) => ({ label: product.name, href: `/products/${product.id}?tab=overview` }))}
          footer={canEdit ? { label: "去导入中心", href: "/imports" } : undefined}
        />
        <PendingCard
          icon={Link2}
          title="待补平台 ID"
          count={missingPlatformId.length}
          emptyText="商品都已填写平台 ID"
          links={missingPlatformId.map((product) => ({ label: product.name, href: `/products/${product.id}?tab=overview#platform-mapping` }))}
          footer={canEdit ? { label: "批量导入", href: "/imports" } : undefined}
        />
        <PendingCard
          icon={Tags}
          title="待补卖点"
          count={missingSellingPoints.length}
          emptyText="商品都已填写卖点"
          links={missingSellingPoints.map((product) => ({ label: product.name, href: `/products/${product.id}?tab=overview&drawer=edit` }))}
        />
        <Suspense fallback={<LoadingCard icon={PackageOpen} title="低库存 SKU" />}>
          <LowStockCard stores={stores} />
        </Suspense>
        <Suspense fallback={<LoadingCard icon={ClipboardCheck} title="待审批" />}>
          <ApprovalCard />
        </Suspense>
        <PendingCard
          icon={Megaphone}
          title="可做投放"
          tone="info"
          count={readyForAds.length}
          emptyText="先补店铺和卖点"
          links={readyForAds.map((product) => ({ label: product.name, href: `/products/${product.id}?tab=ads` }))}
        />
      </div>
    </section>
  );
}

/** 低库存：按店铺循环调现有接口；加载中 / 获取失败 / 确实为零分别显示。 */
async function LowStockCard({ stores }: { stores: Store[] }) {
  if (stores.length === 0) {
    return <PendingCard icon={PackageOpen} title="低库存 SKU" count={0} emptyText="还没有店铺" links={[]} />;
  }
  const summaries = await Promise.all(stores.map((store) => getStoreInventorySummary(String(store.id))));
  const failedStores = stores.filter((_, index) => summaries[index] === null);
  const links: PendingLink[] = [];
  let count = 0;
  summaries.forEach((summary, index) => {
    if (!summary) return;
    const lowRows = summary.rows.filter((row) => row.is_low_stock);
    count += lowRows.length;
    if (lowRows.length > 0) {
      links.push({ label: `${stores[index].name}（${lowRows.length} 个）`, href: `/stores/${stores[index].id}?inventory=low` });
    }
  });

  if (failedStores.length === stores.length) {
    return <ErrorCard icon={PackageOpen} title="低库存 SKU" message="库存数据获取失败，请稍后刷新" />;
  }

  return (
    <PendingCard
      icon={PackageOpen}
      title="低库存 SKU"
      count={count}
      emptyText="没有低库存 SKU"
      links={links}
      warning={failedStores.length > 0 ? `${failedStores.map((store) => store.name).join("、")} 获取失败，数字可能偏少` : undefined}
    />
  );
}

/** 待审批：读现有 Agent 审批接口；没有当前 Workspace 时引导去 Agent 中心选择。 */
async function ApprovalCard() {
  const workspaceId = await getActiveWorkspaceId();
  if (!workspaceId) {
    return (
      <PendingCard
        icon={ClipboardCheck}
        title="待审批"
        count={0}
        emptyText="进入 Agent 中心后显示"
        links={[]}
        footer={{ label: "打开 Agent 中心", href: "/agent" }}
      />
    );
  }
  let pendingCount: number;
  try {
    const approvals = await getAgentApprovals(workspaceId);
    pendingCount = approvals.filter((approval) => approval.status === "pending").length;
  } catch (error) {
    const message = error instanceof AgentApiError && error.status === 401 ? "登录已过期，请重新登录" : "审批数据获取失败，请稍后刷新";
    return <ErrorCard icon={ClipboardCheck} title="待审批" message={message} />;
  }
  return (
    <PendingCard
      icon={ClipboardCheck}
      title="待审批"
      count={pendingCount}
      emptyText="没有待审批的 Agent 动作"
      links={pendingCount > 0 ? [{ label: `查看 ${pendingCount} 条待审批`, href: "/agent#approval-inbox" }] : []}
    />
  );
}

function PendingCard({
  icon: Icon,
  title,
  count,
  emptyText,
  links,
  footer,
  warning,
  tone = "todo",
}: {
  icon: typeof StoreIcon;
  title: string;
  count: number;
  emptyText: string;
  links: PendingLink[];
  footer?: PendingLink;
  warning?: string;
  tone?: "todo" | "info";
}) {
  const hasItems = count > 0;
  const badge = !hasItems
    ? "bg-emerald-50 text-emerald-700"
    : tone === "info"
      ? "bg-sky-50 text-sky-700"
      : "bg-amber-50 text-amber-800";
  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {title}
        </div>
        <span className={`rounded px-2 py-0.5 text-sm font-semibold ${badge}`}>
          {count}
          <span className="ml-1 text-xs font-normal">{hasItems ? (tone === "info" ? "可处理" : "待处理") : "已清空"}</span>
        </span>
      </div>
      {hasItems ? (
        <ul className="mt-3 flex flex-col gap-1">
          {links.slice(0, 3).map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="block truncate text-sm text-indigo-700 hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
          {links.length > 3 ? <li className="text-xs text-slate-500">还有 {links.length - 3} 项，见下方商品池</li> : null}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{emptyText}</p>
      )}
      {warning ? <p className="mt-2 text-xs text-amber-800">{warning}</p> : null}
      {footer ? (
        <Link href={footer.href} className="mt-auto pt-3 text-xs font-medium text-slate-600 hover:text-slate-950">
          {footer.label} →
        </Link>
      ) : null}
    </div>
  );
}

function LoadingCard({ icon: Icon, title }: { icon: typeof StoreIcon; title: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {title}
        </div>
        <span className="rounded bg-sky-50 px-2 py-0.5 text-xs text-sky-700">加载中…</span>
      </div>
      <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-slate-100" />
    </div>
  );
}

function ErrorCard({ icon: Icon, title, message }: { icon: typeof StoreIcon; title: string; message: string }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
          {title}
        </div>
        <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-xs text-rose-700">
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          获取失败
        </span>
      </div>
      <p className="mt-3 text-sm text-rose-700">{message}</p>
    </div>
  );
}
