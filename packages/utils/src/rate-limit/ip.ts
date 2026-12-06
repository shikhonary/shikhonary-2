import type { RateLimitMode } from "./types";

type HeaderSource =
  | Headers
  | Record<string, string | string[] | undefined>
  | { get(name: string): string | null | undefined };

export function readEnv(name: string): string | undefined {
  const proc = (
    globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process;
  const val = proc?.env?.[name];
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function getHeaderValue(source: HeaderSource, name: string): string | undefined {
  if (typeof (source as Headers).get === "function") {
    const value = (source as Headers).get(name);
    return typeof value === "string" ? value : undefined;
  }

  const record = source as Record<string, string | string[] | undefined>;
  const direct = record[name] ?? record[name.toLowerCase()];
  if (Array.isArray(direct)) {
    return direct.join(", ");
  }
  return direct;
}

function normalizeIp(raw: string): string {
  let ip = raw.trim();
  // Strip IPv6-mapped IPv4 prefix
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  // Strip bracketed IPv6 port if present: [::1]:1234
  if (ip.startsWith("[")) {
    const closeIdx = ip.indexOf("]");
    if (closeIdx !== -1) {
      ip = ip.slice(1, closeIdx);
    }
  } else if (ip.includes(".") && ip.includes(":")) {
    // IPv4 with port: 1.2.3.4:5678
    ip = ip.split(":")[0] ?? ip;
  }

  // Collapse IPv6 to /64 prefix to prevent trivial subnet rotation
  if (ip.includes(":")) {
    const segments = ip.toLowerCase().split(":").filter((_, i) => i < 4);
    if (segments.length >= 2) {
      return `${segments.join(":")}::/64`;
    }
  }

  return ip;
}

/**
 * Extracts client IP safely behind reverse proxies (Coolify/Traefik + optional Cloudflare).
 *
 * Anti-spoofing:
 * - When `TRUST_CLOUDFLARE=true`, trusts `cf-connecting-ip` / `true-client-ip` set at edge.
 * - Otherwise parses `x-forwarded-for` from right-to-left skipping `TRUSTED_PROXY_COUNT` hops
 *   (default 1 for Coolify Traefik), preventing spoofed left-side headers from bypassing limits.
 */
export function getClientIp(headers: HeaderSource): string {
  const trustCloudflare = readEnv("TRUST_CLOUDFLARE") === "true";

  if (trustCloudflare) {
    const cfIp =
      getHeaderValue(headers, "cf-connecting-ip") ??
      getHeaderValue(headers, "true-client-ip");
    if (cfIp && cfIp.trim().length > 0) {
      return normalizeIp(cfIp);
    }
  }

  const xff = getHeaderValue(headers, "x-forwarded-for");
  if (xff) {
    const parts = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (parts.length > 0) {
      const parsedProxyCount = Number.parseInt(
        readEnv("TRUSTED_PROXY_COUNT") ?? "1",
        10,
      );
      const trustedHops = Number.isFinite(parsedProxyCount) && parsedProxyCount > 0
        ? parsedProxyCount
        : 1;
      const targetIndex = Math.max(0, parts.length - trustedHops);
      const candidate = parts[targetIndex] ?? parts[parts.length - 1];
      if (candidate) {
        return normalizeIp(candidate);
      }
    }
  }

  const realIp = getHeaderValue(headers, "x-real-ip");
  if (realIp && realIp.trim().length > 0) {
    return normalizeIp(realIp);
  }

  return "127.0.0.1";
}

export function getRateLimitMode(): RateLimitMode {
  const raw = (readEnv("RATE_LIMIT_MODE") ?? "enforce").toLowerCase();
  if (raw === "off" || raw === "disabled" || raw === "false") return "off";
  if (raw === "dry-run" || raw === "shadow") return "dry-run";
  return "enforce";
}
