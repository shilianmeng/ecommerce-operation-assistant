import { Users } from "lucide-react";
import Link from "next/link";

import { Notice, StatusBadge } from "@/components/ui/notice";
import { getCurrentUser, getUsers } from "@/lib/api";
import { getAuthToken } from "@/lib/session";
import type { UserAccount } from "@/types";

import { RoleSelect, SectionTitle, SettingsHeader, TextInput } from "../_components/fields";
import { ROLES, roleLabel } from "../_lib/roles";

const RESULT_MESSAGES: Record<string, { tone: "success" | "error"; text: string }> = {
  created: { tone: "success", text: "用户已创建。" },
  failed: { tone: "error", text: "用户创建失败，请检查邮箱是否重复、密码是否至少 8 位。" },
  role_updated: { tone: "success", text: "角色已修改，马上生效。" },
  disabled: { tone: "success", text: "账号已停用，对方不能再登录或操作。需要时可以重新启用。" },
  enabled: { tone: "success", text: "账号已启用。" },
  password_updated: { tone: "success", text: "密码已重置，下次登录请使用新密码。" },
  invalid_password: { tone: "error", text: "密码需为 8–128 位；重置密码时，两次输入必须一致，请重新填写。" },
  update_failed: { tone: "error", text: "修改没有成功，请刷新后重试。" },
};

type UsersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** 系统设置 / 用户管理。用户列表只有具备管理权限时才请求。 */
export default async function UsersPage({ searchParams }: UsersPageProps) {
  const token = await getAuthToken();
  const currentUser = token ? await getCurrentUser(token) : null;
  const canManageUsers = Boolean(currentUser?.permissions.can_manage_users);
  const users = canManageUsers ? await getUsers() : [];
  const userStatus = (await searchParams).user;
  const result = typeof userStatus === "string" ? RESULT_MESSAGES[userStatus] : undefined;

  return (
    <main className="px-4 py-6 text-slate-950 lg:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <SettingsHeader title="用户管理" description="添加账号，修改角色，停用或重新启用账号。">
          <Link href="/settings/permissions" className="text-sm font-medium text-indigo-700 hover:underline">
            各角色能做什么
          </Link>
        </SettingsHeader>

        {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}

        {currentUser && canManageUsers ? (
          <UserManagementPanel users={users} currentUserId={currentUser.id} />
        ) : currentUser ? (
          <Notice tone="info">当前账号没有用户管理权限，只有 Owner 可以查看和添加用户。</Notice>
        ) : (
          <Notice tone="error">账号信息读取失败，请确认后端服务已经启动。</Notice>
        )}
      </div>
    </main>
  );
}

/** 添加用户表单和用户列表。 */
function UserManagementPanel({ users, currentUserId }: { users: UserAccount[]; currentUserId: number }) {
  return (
    <>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <SectionTitle
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          title="添加用户"
          subtitle="初始密码必填，长度为 8–128 位；创建后可在下方重置"
          tone="bg-sky-700"
        />
        <form action="/settings/users/create" method="post" className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr_180px_180px_auto] lg:items-end">
          <TextInput label="邮箱" name="email" type="email" required defaultValue="" placeholder="ops@example.com" />
          <TextInput label="姓名" name="display_name" required defaultValue="" placeholder="运营同学" />
          <RoleSelect />
          <label className="block">
            <span className="text-sm font-medium text-slate-700">初始密码</span>
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={128}
              required
              autoComplete="new-password"
              placeholder="至少 8 位"
              className="mt-2 h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            />
          </label>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-md bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            添加用户
          </button>
        </form>
      </section>

      <section className="rounded-md border border-slate-200 bg-white">
        <h2 className="border-b border-slate-200 px-5 py-4 text-base font-semibold">用户列表（{users.length}）</h2>
        {users.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-500">用户列表读取失败，请刷新重试。</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {users.map((user) => (
              <li key={user.id} className="flex flex-col gap-3 px-5 py-3 text-sm md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="truncate font-medium text-slate-950">{user.display_name}</span>
                    <StatusBadge
                      tone={user.status === "active" ? "done" : "idle"}
                      label={user.status === "active" ? "启用" : "停用"}
                    />
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
                </div>
                {user.id === currentUserId ? (
                  <p className="text-slate-500">{roleLabel(user.role)} · 当前账号，不能改自己</p>
                ) : (
                  <UserActions user={user} />
                )}
                <details className="shrink-0 md:max-w-xs">
                  <summary className="cursor-pointer text-sm font-medium text-indigo-700">重置密码</summary>
                  <form action="/settings/users/update" method="post" className="mt-3 grid gap-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                    <input type="hidden" name="user_id" value={user.id} />
                    <p className="text-xs text-slate-500">为 {user.display_name} 设置新密码</p>
                    <label className="grid gap-1 text-sm">新密码
                      <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="h-9 min-w-0 rounded-md border border-slate-200 bg-white px-2" />
                    </label>
                    <label className="grid gap-1 text-sm">再次输入新密码
                      <input name="password_confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="h-9 min-w-0 rounded-md border border-slate-200 bg-white px-2" />
                    </label>
                    <button type="submit" className="btn-primary">确认重置密码</button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/** 单个用户的操作：改角色、停用或启用。角色要点保存才提交，避免误选直接生效。 */
function UserActions({ user }: { user: UserAccount }) {
  const isActive = user.status === "active";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action="/settings/users/update" method="post" className="flex items-center gap-2">
        <input type="hidden" name="user_id" value={user.id} />
        {/* key 带上角色，保存后下拉框跟着最新角色重置。 */}
        <select
          key={user.role}
          name="role"
          defaultValue={user.role}
          aria-label={`${user.display_name}的角色`}
          className="h-10 rounded-md border border-slate-200 bg-white px-2 text-sm text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
        >
          {ROLES.map((role) => (
            <option key={role.key} value={role.key}>
              {role.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          aria-label={`保存${user.display_name}的角色`}
          className="h-10 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50"
        >
          保存角色
        </button>
      </form>
      <form action="/settings/users/update" method="post">
        <input type="hidden" name="user_id" value={user.id} />
        <input type="hidden" name="status" value={isActive ? "disabled" : "active"} />
        <button
          type="submit"
          aria-label={`${isActive ? "停用" : "启用"}${user.display_name}`}
          className={`h-10 whitespace-nowrap rounded-md border bg-white px-3 font-medium ${
            isActive ? "border-rose-200 text-rose-700 hover:bg-rose-50" : "border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {isActive ? "停用" : "启用"}
        </button>
      </form>
    </div>
  );
}
