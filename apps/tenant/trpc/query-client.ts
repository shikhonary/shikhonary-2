import {
  defaultShouldDehydrateQuery,
  isServer,
  QueryClient,
} from "@tanstack/react-query";

function isNonRetryableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    status?: number;
    data?: { httpStatus?: number; code?: string };
    shape?: { data?: { httpStatus?: number; code?: string } };
  };
  const code = err.data?.code ?? err.shape?.data?.code;
  const httpStatus =
    err.status ?? err.data?.httpStatus ?? err.shape?.data?.httpStatus;

  if (
    code === "TOO_MANY_REQUESTS" ||
    code === "UNAUTHORIZED" ||
    code === "FORBIDDEN" ||
    code === "NOT_FOUND" ||
    code === "BAD_REQUEST"
  ) {
    return true;
  }

  return typeof httpStatus === "number" && httpStatus >= 400 && httpStatus < 500;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1_000,
        retry: (failureCount, error) => {
          if (isNonRetryableError(error)) return false;
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
      dehydrate: {
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient() {
  if (isServer) {
    return makeQueryClient();
  }
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
