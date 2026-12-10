import { redirect } from "next/navigation";

/** 旧的 /settings 地址保留，直接进入模型配置。 */
export default function SettingsPage() {
  redirect("/settings/models");
}
