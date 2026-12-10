import { SceneListEditor } from "@/components/scene-list-editor";
import type { CreativePlan } from "@/types";
import { planList, planScenes, planText, planValue } from "@/lib/plan-content";

type VideoScriptEditFormProps = {
  productId: number;
  script: CreativePlan;
};

/** 渲染 VideoScriptEditForm 组件，集中展示视频script编辑表单所需的数据、状态和操作入口。 */
export function VideoScriptEditForm({ productId, script }: VideoScriptEditFormProps) {
  return (
    <form
      action={`/products/${productId}/creative-plans/${script.id}/video-script/update`}
      method="post"
      className="mt-4 grid min-w-0 grid-cols-1 gap-3 border-t border-slate-200 pt-4"
    >
      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">脚本标题</span>
        <input
          name="title"
          defaultValue={script.title}
          className="h-10 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
        />
      </label>

      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">测试角度</span>
        <textarea
          name="angle"
          defaultValue={planText(script.content, "angle")}
          rows={2}
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_140px]">
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-slate-500">开头钩子</span>
          <input
            name="hook"
            defaultValue={planText(script.content, "hook")}
            className="h-10 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
          />
        </label>
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-slate-500">时长/秒</span>
          <input
            name="duration_seconds"
            type="number"
            min={15}
            max={60}
            defaultValue={planValue(script.content, "duration_seconds")}
            className="h-10 rounded-md border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
          />
        </label>
      </div>

      <div className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">镜头分镜</span>
        <SceneListEditor initialScenes={planScenes(script.content)} />
      </div>

      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">卖点证明</span>
        <textarea
          name="selling_point_proof"
          defaultValue={planList(script.content, "selling_point_proof").join("\n")}
          rows={3}
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">转化引导</span>
        <textarea
          name="cta"
          defaultValue={planText(script.content, "cta")}
          rows={2}
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">视频生成提示词</span>
        <textarea
          name="video_prompt"
          defaultValue={planText(script.content, "video_prompt")}
          rows={3}
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <label className="grid min-w-0 gap-1.5">
        {/* 参考图、字幕、配音和剪辑备注都走可编辑字段，避免视频生成变成只读黑盒。 */}
        <span className="text-xs font-medium text-slate-500">参考图 URL</span>
        <textarea
          name="reference_images"
          defaultValue={planList(script.content, "reference_images").join("\n")}
          rows={3}
          placeholder="每行一张参考图，用于图生视频或保持商品外观一致"
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-slate-500">字幕</span>
          <textarea
            name="subtitle_lines"
            defaultValue={planList(script.content, "subtitle_lines").join("\n")}
            rows={4}
            className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
          />
        </label>
        <label className="grid min-w-0 gap-1.5">
          <span className="text-xs font-medium text-slate-500">配音文案</span>
          <textarea
            name="voiceover_text"
            defaultValue={planText(script.content, "voiceover_text")}
            rows={4}
            className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
          />
        </label>
      </div>

      <label className="grid min-w-0 gap-1.5">
        <span className="text-xs font-medium text-slate-500">剪辑备注</span>
        <textarea
          name="edit_notes"
          defaultValue={planText(script.content, "edit_notes")}
          rows={3}
          className="resize-y rounded-md border border-slate-200 px-3 py-2 text-sm leading-6 outline-none focus:border-slate-400"
        />
      </label>

      <button
        type="submit"
        className="inline-flex h-10 w-fit items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        保存修改
      </button>
    </form>
  );
}
