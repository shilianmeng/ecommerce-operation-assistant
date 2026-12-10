import { StatusWatcher } from "@/components/status-watcher";

/** 有图片/视频生成任务在跑时，每 5 秒只查一次任务状态，状态变了才刷新商品页。 */
export function GenerationJobAutoRefresh({
  productId,
  active,
  initialSignature,
}: {
  productId: number;
  active: boolean;
  initialSignature: string;
}) {
  return (
    <StatusWatcher
      url={`/products/${productId}/generation-jobs/status`}
      initialSignature={initialSignature}
      active={active}
      intervalMs={5000}
    />
  );
}
