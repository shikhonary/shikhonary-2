import type { createTenantCaller } from "@workspace/api";

export type ApiCaller = ReturnType<typeof createTenantCaller>;

export interface PageContext {
  pathname?: string;
  paperId?: string;
}

export interface AssistantToolContext {
  caller: ApiCaller;
  headers: Headers;
  pageContext?: PageContext;
}
