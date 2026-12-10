"use client";

import { ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { DRAFT_RESTORED_EVENT } from "@/components/ui/drawer";

export type SceneDraft = {
  shot: string;
  visual: string;
  voiceover: string;
};

const inputClass =
  "w-full rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400";

/** 按镜头逐行编辑分镜，提交时写进隐藏字段 scenes_json，后端接口不变。 */
export function SceneListEditor({ initialScenes, name = "scenes_json" }: { initialScenes: SceneDraft[]; name?: string }) {
  const [scenes, setScenes] = useState<SceneDraft[]>(() =>
    initialScenes.length ? initialScenes : [{ shot: "", visual: "", voiceover: "" }],
  );

  const hiddenRef = useRef<HTMLInputElement>(null);

  // 失败回填：FormDraftKeeper 把暂存的 scenes_json 写回隐藏字段后发事件，这里据此恢复分镜。
  useEffect(() => {
    const hidden = hiddenRef.current;
    if (!hidden) return;
    function handleRestore() {
      try {
        const parsed: unknown = JSON.parse(hidden?.value ?? "");
        if (!Array.isArray(parsed)) return;
        const restored = parsed
          .filter((scene): scene is Record<string, unknown> => Boolean(scene) && typeof scene === "object")
          .map((scene) => ({
            shot: typeof scene.shot === "string" ? scene.shot : "",
            visual: typeof scene.visual === "string" ? scene.visual : "",
            voiceover: typeof scene.voiceover === "string" ? scene.voiceover : "",
          }));
        setScenes(restored.length ? restored : [{ shot: "", visual: "", voiceover: "" }]);
      } catch {
        // 暂存内容损坏时保留当前分镜。
      }
    }
    hidden.addEventListener(DRAFT_RESTORED_EVENT, handleRestore);
    return () => hidden.removeEventListener(DRAFT_RESTORED_EVENT, handleRestore);
  }, []);

  function update(index: number, field: keyof SceneDraft, value: string) {
    setScenes((current) => current.map((scene, i) => (i === index ? { ...scene, [field]: value } : scene)));
  }

  function remove(index: number) {
    setScenes((current) => current.filter((_, i) => i !== index));
  }

  function moveUp(index: number) {
    if (index === 0) return;
    setScenes((current) => {
      const next = [...current];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  const filled = scenes.filter((scene) => scene.shot.trim() || scene.visual.trim() || scene.voiceover.trim());

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <input ref={hiddenRef} type="hidden" data-draft name={name} value={JSON.stringify(filled)} />
      {scenes.map((scene, index) => (
        <div key={index} className="grid min-w-0 grid-cols-1 gap-2 rounded-md border border-slate-200 p-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">镜头 {index + 1}</span>
            <input
              aria-label={`镜头 ${index + 1} 景别或时长`}
              value={scene.shot}
              onChange={(event) => update(index, "shot", event.target.value)}
              placeholder="景别 / 时长，例如：近景 0-3 秒"
              className="h-8 min-w-0 flex-1 rounded-md border border-slate-200 px-2 text-sm outline-none focus:border-slate-400"
            />
            <button
              type="button"
              onClick={() => moveUp(index)}
              disabled={index === 0}
              aria-label={`上移镜头 ${index + 1}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label={`删除镜头 ${index + 1}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            <textarea
              aria-label={`镜头 ${index + 1} 画面`}
              value={scene.visual}
              onChange={(event) => update(index, "visual", event.target.value)}
              rows={2}
              placeholder="画面：拍什么"
              className={inputClass}
            />
            <textarea
              aria-label={`镜头 ${index + 1} 口播`}
              value={scene.voiceover}
              onChange={(event) => update(index, "voiceover", event.target.value)}
              rows={2}
              placeholder="口播：说什么"
              className={inputClass}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setScenes((current) => [...current, { shot: "", visual: "", voiceover: "" }])}
        className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md border border-dashed border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        添加镜头
      </button>
    </div>
  );
}
