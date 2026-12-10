import { cache } from "react";

import type {
  AdExperimentDashboard,
  AgentRun,
  AgentApproval,
  AgentCatalog,
  AgentMemory,
  AgentTask,
  AuthToken,
  ModelSettings,
  Product,
  ProductDetail,
  Store,
  StoreInventoryMovementRow,
  StoreInventorySummary,
  UserAccount,
  WorkspaceAccess,
} from "@/types";
import { authHeaders, workspaceAuthHeaders } from "./session";

const API_BASE_URL =
  process.env.API_INTERNAL_BASE_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8000";

/** 后端服务整体连不上（进程没启动、网络断开）时抛出，由 app/error.tsx 显示可重试的提示，而不是假装“暂无数据”。 */
export class BackendUnavailableError extends Error {
  constructor() {
    super("后端服务连不上");
    this.name = "BackendUnavailableError";
  }
}

/**
 * 读后端数据的公共写法：带登录态、不缓存。
 * 接口返回错误码（没权限、不存在等）时返回调用方给的兜底值；整个后端连不上时抛 BackendUnavailableError。
 */
async function getOrFallback<T>(path: string, fallback: T, headers?: Record<string, string>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: headers ?? (await authHeaders()),
      cache: "no-store",
    });
  } catch {
    throw new BackendUnavailableError();
  }
  if (!response.ok) return fallback;
  try {
    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

/** 工作台和商品列表的商品池；导入或生成后要看到新状态，所以不缓存。 */
export async function getProducts(): Promise<Product[]> {
  const products: Product[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await getOrFallback<Product[]>(`/api/v1/products?offset=${offset}&limit=100`, []);
    products.push(...page);
    if (page.length < 100) return products;
  }
}

export async function getStores(): Promise<Store[]> {
  return getOrFallback<Store[]>("/api/v1/stores", []);
}

export async function getStore(id: string): Promise<Store | null> {
  return getOrFallback<Store | null>(`/api/v1/stores/${id}`, null);
}

export async function getStoreInventorySummary(id: string): Promise<StoreInventorySummary | null> {
  return getOrFallback<StoreInventorySummary | null>(`/api/v1/stores/${id}/inventory-summary`, null);
}

export async function getStoreInventoryMovements(id: string): Promise<StoreInventoryMovementRow[]> {
  return getOrFallback<StoreInventoryMovementRow[]>(`/api/v1/stores/${id}/inventory-movements`, []);
}

/** 商品详情：一次读取完整单品闭环数据，各页签在页面内取用。 */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  return getOrFallback<ProductDetail | null>(`/api/v1/products/${id}`, null);
}

export async function getAdExperimentDashboard(id: string): Promise<AdExperimentDashboard | null> {
  return getOrFallback<AdExperimentDashboard | null>(`/api/v1/products/${id}/ad-experiments/dashboard`, null);
}

export async function getAgentRuns(id: string): Promise<AgentRun[]> {
  return getOrFallback<AgentRun[]>(`/api/v1/products/${id}/agent-runs`, []);
}

/** 请求后端获取Workspace接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getWorkspaces(): Promise<WorkspaceAccess[]> {
  return fetchAgentResource<WorkspaceAccess[]>("/api/v1/workspaces", await authHeaders());
}

/** 请求后端获取Agentcatalog接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getAgentCatalog(workspaceId: number): Promise<AgentCatalog | null> {
  return fetchAgentResource<AgentCatalog | null>(
    `/api/v1/workspaces/${workspaceId}/agent/catalog`,
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 请求后端获取Agent任务接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getAgentTasks(workspaceId: number): Promise<AgentTask[]> {
  return fetchAgentResource<AgentTask[]>(
    `/api/v1/workspaces/${workspaceId}/agent/tasks`,
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 请求后端获取Agent审批接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getAgentApprovals(workspaceId: number): Promise<AgentApproval[]> {
  return fetchAgentResource<AgentApproval[]>(
    `/api/v1/workspaces/${workspaceId}/agent/approvals`,
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 请求后端获取Agent记忆接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getAgentMemories(workspaceId: number): Promise<AgentMemory[]> {
  return fetchAgentResource<AgentMemory[]>(
    `/api/v1/workspaces/${workspaceId}/agent/memories`,
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 请求后端获取Workspace商品接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getWorkspaceProducts(workspaceId: number): Promise<Product[]> {
  return fetchAgentResource<Product[]>(
    "/api/v1/products",
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 请求后端获取Workspacestores接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function getWorkspaceStores(workspaceId: number): Promise<Store[]> {
  return fetchAgentResource<Store[]>(
    "/api/v1/stores",
    await workspaceAuthHeaders(workspaceId),
  );
}

/** 模型配置：接口只返回脱敏 key，页面能看配置状态但拿不到明文密钥。 */
export async function getModelSettings(): Promise<ModelSettings | null> {
  return getOrFallback<ModelSettings | null>("/api/v1/model-settings", null);
}

export async function getUsers(): Promise<UserAccount[]> {
  return getOrFallback<UserAccount[]>("/api/v1/users", []);
}

/** 请求后端登录接口，统一处理认证、Workspace、错误和强类型响应。 */
export async function login(email: string, password: string): Promise<AuthToken | null> {
  try {
    // 登录失败统一返回 null，让页面只展示通用错误，避免泄露账号是否存在。
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      return null;
    }

    return response.json();
  } catch {
    return null;
  }
}

/** 当前登录用户。用 React cache 包一层：同一次页面渲染里布局和页面各调一次，只真正请求一次。 */
export const getCurrentUser = cache(async (token: string): Promise<UserAccount | null> => {
  try {
    return await getOrFallback<UserAccount | null>("/api/v1/auth/me", null, { Authorization: `Bearer ${token}` });
  } catch {
    // 布局也要用当前用户：后端连不上时按未登录处理，让页面自己的错误提示来说明原因。
    return null;
  }
});

export { API_BASE_URL };

export class AgentApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

/** 请求后端请求Agentresource接口，统一处理认证、Workspace、错误和强类型响应。 */
async function fetchAgentResource<T>(
  path: string,
  headers: Record<string, string>,
): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { headers, cache: "no-store" });
    if (!response.ok) {
      throw new AgentApiError(`Agent API request failed: ${response.status}`, response.status);
    }
    return response.json();
  } catch (error) {
    if (error instanceof AgentApiError) throw error;
    throw new AgentApiError("Agent API is unavailable", null);
  }
}
