import { backendFetch, describeFailure, formLines, formText, redirectWithNotice } from "@/lib/bff";
import type { ProductDetail } from "@/types";

type RouteContext = {
  params: Promise<{ id: string; planId: string }>;
};

type Scene = { shot: string; visual: string; voiceover: string };

/** 保存人工修改后的视频脚本，完成后回到视频页签并给出结果提示。 */
export async function POST(request: Request, context: RouteContext) {
  const { id, planId } = await context.params;
  const back = `/products/${id}?tab=video`;
  // 失败时带上 edit=脚本 id：页面据此展开这条脚本的编辑区，并回填提交前暂存的输入。
  const failBack = `${back}&edit=${planId}`;
  const formData = await request.formData();
  // 读取原脚本要带登录态：之前漏了认证头，后端返回 401，导致每次保存都失败。
  const productResponse = await backendFetch(`/api/v1/products/${id}`);

  if (!productResponse?.ok) {
    redirectWithNotice(failBack, "error", await describeFailure(productResponse, "保存视频脚本"));
  }

  const product = (await productResponse.json()) as ProductDetail;
  const script = product.creative_plans.find((item) => String(item.id) === planId);
  if (!script) {
    redirectWithNotice(failBack, "error", "保存视频脚本失败：这个脚本已经不存在，请刷新页面后再试。");
  }

  const scenes = parseScenes(formText(formData, "scenes_json"));
  if (scenes === null) {
    // 分镜解析失败时明确报错，不再悄悄沿用旧分镜（那样用户会以为改动已保存）。
    redirectWithNotice(failBack, "error", "保存视频脚本失败：镜头分镜格式不正确，请刷新页面后重新编辑。");
  }

  const title = formText(formData, "title") || script.title;
  const angle = formText(formData, "angle");
  const durationSeconds = Number(formText(formData, "duration_seconds"));
  const content = {
    ...script.content,
    angle,
    hook: formText(formData, "hook"),
    duration_seconds: Number.isFinite(durationSeconds) && durationSeconds > 0
      ? durationSeconds
      : script.content.duration_seconds,
    scenes,
    selling_point_proof: formLines(formData, "selling_point_proof"),
    cta: formText(formData, "cta"),
    video_prompt: formText(formData, "video_prompt"),
    reference_images: formLines(formData, "reference_images"),
    subtitle_lines: formLines(formData, "subtitle_lines"),
    voiceover_text: formText(formData, "voiceover_text"),
    edit_notes: formText(formData, "edit_notes"),
    edited_by_user: true,
  };

  const response = await backendFetch(`/api/v1/products/${id}/creative-plans/${planId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      rationale: angle || script.rationale,
      content,
    }),
  });

  if (!response?.ok) {
    redirectWithNotice(failBack, "error", await describeFailure(response, "保存视频脚本"));
  }
  redirectWithNotice(back, "success", `视频脚本“${title}”已保存。`);
}

/** 解析分镜编辑器提交的 scenes_json；格式不对返回 null。 */
function parseScenes(rawValue: string): Scene[] | null {
  if (!rawValue) return [];
  try {
    const parsed: unknown = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .filter((scene): scene is Record<string, unknown> => Boolean(scene) && typeof scene === "object")
      .map((scene) => ({
        shot: typeof scene.shot === "string" ? scene.shot.trim() : "",
        visual: typeof scene.visual === "string" ? scene.visual.trim() : "",
        voiceover: typeof scene.voiceover === "string" ? scene.voiceover.trim() : "",
      }))
      .filter((scene) => scene.shot || scene.visual || scene.voiceover);
  } catch {
    return null;
  }
}
