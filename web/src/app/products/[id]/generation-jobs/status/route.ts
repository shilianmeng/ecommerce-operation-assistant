import { NextResponse } from "next/server";

import { backendFetch } from "@/lib/bff";
import { statusSignature } from "@/lib/status-signature";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 轮询用：只查这个商品生成任务的状态，返回状态签名，不渲染整页。 */
export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const response = await backendFetch(`/api/v1/products/${id}/generation-jobs/status`);
  if (!response?.ok) {
    return NextResponse.json({ error: "unavailable" }, { status: response?.status ?? 502 });
  }
  const jobs = (await response.json()) as Array<{ id: number; status: string }>;
  return NextResponse.json({ signature: statusSignature(jobs) });
}
