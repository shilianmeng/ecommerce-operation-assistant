import { Check, Minus } from "lucide-react";
import { Fragment } from "react";

import { Notice } from "@/components/ui/notice";
import { getCurrentUser } from "@/lib/api";
import { getAuthToken } from "@/lib/session";

import { SettingsHeader } from "../_components/fields";
import { PERMISSION_GROUPS, ROLES, roleLabel } from "../_lib/roles";

/** 系统设置 / 权限说明。三种角色的权限写在后端，这里只展示，不提供修改。 */
export default async function PermissionsPage() {
  const token = await getAuthToken();
  const currentUser = token ? await getCurrentUser(token) : null;

  return (
    <main className="px-4 py-6 text-slate-950 lg:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <SettingsHeader title="权限说明" description="三种角色各自能做什么。" />
        <Notice tone="info">
          {currentUser ? `你当前的角色是 ${roleLabel(currentUser.role)}。` : ""}权限跟着角色走，规则由系统固定，这里只能查看。
        </Notice>

        <div className="grid gap-3 sm:grid-cols-3">
          {ROLES.map((role) => (
            <div key={role.key} className="rounded-md border border-slate-200 bg-white px-4 py-3">
              <p className="text-sm font-semibold">{role.label}</p>
              <p className="mt-1 text-sm text-slate-500">{role.summary}</p>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
          <table className="w-full table-fixed text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th scope="col" className="w-[46%] px-3 py-3 text-left font-semibold sm:px-5">
                  操作
                </th>
                {ROLES.map((role) => (
                  <th key={role.key} scope="col" className="px-1 py-3 text-center font-semibold">
                    {role.key[0].toUpperCase() + role.key.slice(1)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_GROUPS.map((group) => (
                <Fragment key={group.title}>
                  <tr className="border-t border-slate-200 bg-slate-50/60">
                    <th scope="colgroup" colSpan={4} className="px-3 py-2 text-left text-xs font-semibold text-slate-600 sm:px-5">
                      {group.title}
                    </th>
                  </tr>
                  {group.items.map((item) => (
                    <tr key={item.label} className="border-t border-slate-100">
                      <th scope="row" className="px-3 py-3 text-left font-normal text-slate-700 sm:px-5">
                        {item.label}
                      </th>
                      {ROLES.map((role) => (
                        <td key={role.key} className="px-1 py-3 text-center">
                          {item.roles.includes(role.key) ? (
                            <>
                              <Check className="mx-auto h-4 w-4 text-emerald-600" aria-hidden="true" />
                              <span className="sr-only">可以</span>
                            </>
                          ) : (
                            <>
                              <Minus className="mx-auto h-4 w-4 text-slate-300" aria-hidden="true" />
                              <span className="sr-only">不可以</span>
                            </>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
