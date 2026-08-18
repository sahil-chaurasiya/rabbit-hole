import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set(["localhost", "metadata.google.internal"]);

/**
 * Returns true if the given IP address falls within a private, loopback,
 * link-local, or otherwise non-routable range that should never be
 * reachable from a server-side metadata fetch (SSRF protection).
 */
function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    const [a, b] = parts;
    if (a === 127) return true; // loopback
    if (a === 10) return true; // private
    if (a === 172 && b >= 16 && b <= 31) return true; // private
    if (a === 192 && b === 168) return true; // private
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1") return true; // loopback
    if (lower.startsWith("fe80:")) return true; // link-local
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // unique local
    if (lower.startsWith("::ffff:")) {
      // IPv4-mapped IPv6
      const v4 = lower.split(":").pop();
      if (v4 && net.isIPv4(v4)) return isPrivateIp(v4);
    }
    return false;
  }
  return true; // unknown format, treat as unsafe
}

export class UnsafeUrlError extends Error {}

/**
 * Validates a URL is safe to fetch server-side: http/https only, resolvable
 * hostname, and not pointing at loopback/private/link-local/cloud metadata
 * addresses. Throws UnsafeUrlError if unsafe.
 */
export async function assertSafeUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError("Invalid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UnsafeUrlError("Only http/https URLs are allowed");
  }

  const hostname = parsed.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new UnsafeUrlError("This host is not allowed");
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new UnsafeUrlError("Private network addresses are not allowed");
    }
    return parsed;
  }

  let addresses: string[];
  try {
    const results = await dns.lookup(hostname, { all: true });
    addresses = results.map((r) => r.address);
  } catch {
    throw new UnsafeUrlError("Could not resolve host");
  }

  if (addresses.length === 0 || addresses.some(isPrivateIp)) {
    throw new UnsafeUrlError("This host resolves to a disallowed address");
  }

  return parsed;
}

export interface FetchedMetadata {
  title: string | null;
  description: string | null;
  hostname: string;
  favicon: string | null;
}

const FETCH_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 1_000_000; // 1MB cap while scanning for head metadata

export async function fetchUrlMetadata(rawUrl: string): Promise<FetchedMetadata> {
  const url = await assertSafeUrl(rawUrl);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": "RabbitHole-MetadataBot/1.0" },
    });

    if (!res.ok || !res.body) {
      return { title: null, description: null, hostname: url.hostname, favicon: null };
    }

    const reader = res.body.getReader();
    let received = 0;
    let html = "";
    const decoder = new TextDecoder();

    while (received < MAX_RESPONSE_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      html += decoder.decode(value, { stream: true });
      if (/<\/head>/i.test(html)) break;
    }
    reader.cancel().catch(() => {});

    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    const descMatch = html.match(
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i
    ) ?? html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const ogTitleMatch = html.match(
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)["']/i
    );

    return {
      title: (ogTitleMatch?.[1] || titleMatch?.[1] || "").trim() || null,
      description: (descMatch?.[1] || "").trim() || null,
      hostname: url.hostname,
      favicon: `${url.protocol}//${url.hostname}/favicon.ico`,
    };
  } catch {
    return { title: null, description: null, hostname: url.hostname, favicon: null };
  } finally {
    clearTimeout(timeout);
  }
}
