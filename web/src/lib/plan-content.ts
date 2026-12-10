import type { GenerationJob } from "@/types";

/** 创意方案 content 来自模型或旧数据，结构不可信；这里统一做类型收窄，坏值按空处理。 */

/** 读文本字段，非字符串返回空串。 */
export function planText(content: Record<string, unknown>, key: string): string {
  const value = content[key];
  return typeof value === "string" ? value : "";
}

/** 读文本或数字字段（如时长），统一成字符串。 */
export function planValue(content: Record<string, unknown>, key: string): string {
  const value = content[key];
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

/** 读字符串数组字段，非字符串的项丢掉。 */
export function planList(content: Record<string, unknown>, key: string): string[] {
  const value = content[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** 读视频分镜，只保留可编辑的镜头 / 画面 / 口播三个字段。 */
export function planScenes(content: Record<string, unknown>): Array<{ shot: string; visual: string; voiceover: string }> {
  const scenes = content.scenes;
  if (!Array.isArray(scenes)) return [];
  return scenes
    .filter((scene): scene is Record<string, unknown> => Boolean(scene) && typeof scene === "object")
    .map((scene) => ({
      shot: typeof scene.shot === "string" ? scene.shot : "",
      visual: typeof scene.visual === "string" ? scene.visual : "",
      voiceover: typeof scene.voiceover === "string" ? scene.voiceover : "",
    }));
}

/** worker 可能返回完整 URL，也可能是后端媒体相对路径；展示时补齐后端地址。 */
export function absoluteMediaUrl(url: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000"}${url}`;
}

/** 生成任务的结果地址，只认明确的字符串 URL。 */
export function jobResultUrl(job: GenerationJob): string | null {
  const value = job.result.url;
  return typeof value === "string" && value ? value : null;
}
