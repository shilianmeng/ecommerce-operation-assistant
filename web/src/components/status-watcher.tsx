"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * 轻量轮询：定时请求一个只返回状态签名的接口，签名变了才整页刷新一次；
 * 浏览器标签页在后台时暂停，切回来立刻查一次。
 */
export function StatusWatcher({
  url,
  initialSignature,
  active,
  intervalMs,
}: {
  url: string;
  initialSignature: string;
  active: boolean;
  intervalMs: number;
}) {
  const router = useRouter();
  const signatureRef = useRef(initialSignature);

  useEffect(() => {
    signatureRef.current = initialSignature;
  }, [initialSignature]);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let inFlight = false;

    async function check() {
      if (document.hidden || inFlight) return;
      inFlight = true;
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { signature?: unknown };
        if (!stopped && typeof data.signature === "string" && data.signature !== signatureRef.current) {
          signatureRef.current = data.signature;
          router.refresh();
        }
      } catch {
        // 偶尔失败不打扰用户，下一轮再查。
      } finally {
        inFlight = false;
      }
    }

    function handleVisibility() {
      if (!document.hidden) void check();
    }

    const timer = window.setInterval(check, intervalMs);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [active, intervalMs, router, url]);

  return null;
}
