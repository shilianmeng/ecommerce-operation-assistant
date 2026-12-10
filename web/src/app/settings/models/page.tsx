import { Bot, ImageIcon, KeyRound, Video } from "lucide-react";

import { Notice } from "@/components/ui/notice";
import { getCurrentUser, getModelSettings } from "@/lib/api";
import { getAuthToken } from "@/lib/session";

import {
  NumberInput,
  ProviderSelect,
  SecretInput,
  SectionTitle,
  SettingsHeader,
  StatusPill,
  TestButton,
  TextInput,
} from "../_components/fields";

type ModelSettingsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** 系统设置 / 模型配置。后端只允许可编辑账号读取模型配置，只读账号直接说明原因。 */
export default async function ModelSettingsPage({ searchParams }: ModelSettingsPageProps) {
  const token = await getAuthToken();
  const currentUser = token ? await getCurrentUser(token) : null;
  const canEdit = Boolean(currentUser?.permissions.can_edit);
  const settings = canEdit ? await getModelSettings() : null;
  const params = await searchParams;
  const saveStatus = scalar(params.save);
  const testStatus = scalar(params.status);
  const testTarget = scalar(params.test);
  const testMessage = scalar(params.message);

  if (!settings) {
    return (
      <main className="px-4 py-6 text-slate-950 lg:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">
          <SettingsHeader title="模型配置" description="文本、图片、视频模型的接口和密钥。" />
          {currentUser && !canEdit ? (
            <Notice tone="info">当前账号是只读权限，不能查看模型配置。需要的话请联系 Owner。</Notice>
          ) : (
            <Notice tone="error">模型配置读取失败，请确认后端服务已经启动。</Notice>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="px-4 py-6 text-slate-950 lg:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <SettingsHeader title="模型配置" description="文本、图片、视频模型的接口和密钥。">
          <div className="grid gap-3 sm:grid-cols-3">
            <StatusPill
              label="文本模型"
              value={settings.text.model || "未配置"}
              active={settings.text.has_api_key && Boolean(settings.text.model)}
            />
            <StatusPill
              label="图片模型"
              value={settings.image.model || "未配置"}
              active={settings.image.has_api_key && Boolean(settings.image.model)}
            />
            <StatusPill
              label="视频模型"
              value={settings.video.model || "未配置"}
              active={settings.video.has_api_key && Boolean(settings.video.model)}
            />
          </div>
        </SettingsHeader>

        {saveStatus ? (
          <Notice tone={saveStatus === "ok" ? "success" : "error"}>
            {saveStatus === "ok" ? "配置已保存，下一次调用会使用新模型。" : "配置保存失败。"}
          </Notice>
        ) : null}

        {testStatus ? (
          <Notice tone={testStatus === "ok" ? "success" : "error"}>
            {`${testTargetLabel(testTarget)}测试${testStatus === "ok" ? "通过" : "失败"}：${testMessage || "-"}`}
          </Notice>
        ) : null}

        <form
          id="model-settings-form"
          action="/settings/update"
          method="post"
          className="grid gap-6 xl:grid-cols-3"
        >
          <section className="rounded-md border border-slate-200 bg-white p-5">
            <SectionTitle
              icon={<Bot className="h-5 w-5" aria-hidden="true" />}
              title="文本模型"
              subtitle="用于诊断、主图方案、视频脚本和复盘。"
              tone="bg-slate-950"
            />
            <div className="mt-5 space-y-4">
              <TextInput
                label="Base URL"
                name="text_base_url"
                defaultValue={settings.text.base_url}
                placeholder="https://api.deepseek.com"
              />
              <TextInput
                label="Model"
                name="text_model"
                defaultValue={settings.text.model}
                placeholder="deepseek-v4-pro"
              />
              <SecretInput
                label="API Key"
                name="text_api_key"
                masked={settings.text.api_key_masked}
              />
            </div>
          </section>

          <section className="rounded-md border border-slate-200 bg-white p-5">
            <SectionTitle
              icon={<ImageIcon className="h-5 w-5" aria-hidden="true" />}
              title="图片模型"
              subtitle="用于主图方案的一键出图。"
              tone="bg-emerald-600"
            />
            <div className="mt-5 space-y-4">
              <TextInput
                label="Provider"
                name="image_provider"
                defaultValue={settings.image.provider}
                placeholder="dashscope"
              />
              <TextInput
                label="Model"
                name="image_model"
                defaultValue={settings.image.model}
                placeholder="wan2.6-t2i"
              />
              <TextInput
                label="Base URL"
                name="image_base_url"
                defaultValue={settings.image.base_url}
                placeholder="https://dashscope.aliyuncs.com/api/v1"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Size"
                  name="image_size"
                  defaultValue={settings.image.size}
                  placeholder="1280*1280"
                />
                <TextInput
                  label="业务空间 ID"
                  name="image_workspace_id"
                  defaultValue={settings.image.workspace_id}
                  placeholder="llm-..."
                />
                <NumberInput
                  label="轮询间隔秒"
                  name="image_poll_interval_seconds"
                  defaultValue={settings.image.poll_interval_seconds}
                />
                <NumberInput
                  label="最大轮询次数"
                  name="image_poll_max_attempts"
                  defaultValue={settings.image.poll_max_attempts}
                />
              </div>
              <SecretInput
                label="API Key"
                name="image_api_key"
                masked={settings.image.api_key_masked}
              />
            </div>
          </section>

          <section className="rounded-md border border-slate-200 bg-white p-5">
            <SectionTitle
              icon={<Video className="h-5 w-5" aria-hidden="true" />}
              title="视频模型"
              subtitle="用于短视频脚本的一键成片。"
              tone="bg-violet-600"
            />
            <div className="mt-5 space-y-4">
              <ProviderSelect
                label="Provider"
                name="video_provider"
                defaultValue={settings.video.provider}
              />
              <TextInput
                label="Model"
                name="video_model"
                defaultValue={settings.video.model}
                placeholder="wan2.6-t2v"
              />
              <TextInput
                label="Base URL"
                name="video_base_url"
                defaultValue={settings.video.base_url}
                placeholder="https://dashscope.aliyuncs.com/api/v1"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Size"
                  name="video_size"
                  defaultValue={settings.video.size}
                  placeholder="1280*720"
                />
                <NumberInput
                  label="时长秒"
                  name="video_duration"
                  defaultValue={settings.video.duration}
                />
                <TextInput
                  label="业务空间 ID"
                  name="video_workspace_id"
                  defaultValue={settings.video.workspace_id}
                  placeholder="llm-..."
                />
                <NumberInput
                  label="轮询间隔秒"
                  name="video_poll_interval_seconds"
                  defaultValue={settings.video.poll_interval_seconds}
                />
                <NumberInput
                  label="最大轮询次数"
                  name="video_poll_max_attempts"
                  defaultValue={settings.video.poll_max_attempts}
                />
              </div>
              <SecretInput
                label="API Key"
                name="video_api_key"
                masked={settings.video.api_key_masked}
              />
            </div>
          </section>
        </form>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            form="model-settings-form"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            保存配置
          </button>
          <TestButton target="text" label="测试文本模型" />
          <TestButton target="image" label="测试图片模型" />
          <TestButton target="video" label="测试视频模型" />
        </div>
      </div>
    </main>
  );
}

/** 标量，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
function scalar(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** 把testtarget状态映射为中文显示文本，保持页面口径一致。 */
function testTargetLabel(target: string | undefined) {
  if (target === "image") {
    return "图片模型";
  }
  if (target === "video") {
    return "视频模型";
  }
  return "文本模型";
}
