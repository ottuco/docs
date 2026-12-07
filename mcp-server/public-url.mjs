// SSRF guard for the webhook URL validator relay.
//
// Decides whether a URL typed by an anonymous reader may be contacted, and
// returns the single address to pin the connection to (the caller connects to
// that address with SNI/Host = hostname, so DNS rebinding cannot swap it).
// Mirrors Connect's contrib/webhook/destination.py: numeric host spellings are
// read the way the system resolver reads them (inet_aton) before judging, and
// any non-global address is refused.

import { BlockList, isIP } from "node:net";
import dns from "node:dns";

export const ERRORS = Object.freeze({
  scheme: "Use an https:// URL.",
  port: "Use port 443 or 8443.",
  userinfo: "Remove the user name or password from the URL.",
  notPublic: "This address is not reachable from the internet.",
  unresolved: "The host name does not resolve.",
});

const ALLOWED_PORTS = new Set([443, 8443]);

const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
  ["192.88.99.0", 24],
]) {
  blocked.addSubnet(network, prefix, "ipv4");
}
blocked.addAddress("255.255.255.255", "ipv4");
// IPv6 is default-deny: public only inside global unicast 2000::/3 and
// outside the non-global blocks carved from it (Python's is_global, as in
// Connect's guard). Everything else (::/96, 100::/64, 64:ff9b:1::/48,
// fc00::/7, fe80::/10, fec0::/10, ff00::/8, ...) is refused by default.
const globalUnicast = new BlockList();
globalUnicast.addSubnet("2000::", 3, "ipv6");
for (const [network, prefix] of [
  ["2001::", 23], // IETF protocol assignments, incl. Teredo 2001::/32
  ["2001:db8::", 32], // documentation
  ["2002::", 16], // 6to4, can embed a private IPv4
]) {
  blocked.addSubnet(network, prefix, "ipv6");
}

// inet_aton: 1-4 dot-separated parts, each decimal, octal (leading 0) or hex
// (0x); the last part fills all remaining bytes. Returns dotted quad or null.
function inetAton(text) {
  const parts = text.split(".");
  if (parts.length > 4) return null;
  const values = [];
  for (const part of parts) {
    let value;
    if (/^0x[0-9a-f]*$/i.test(part)) value = part.length === 2 ? 0 : parseInt(part.slice(2), 16);
    else if (/^0[0-7]*$/.test(part)) value = parseInt(part, 8);
    else if (/^[1-9][0-9]*$/.test(part)) value = parseInt(part, 10);
    else return null;
    values.push(value);
  }
  const last = values.pop();
  if (values.some((v) => v > 255) || last >= 2 ** (8 * (4 - values.length))) return null;
  let number = last;
  values.forEach((v, i) => {
    number += v * 2 ** (8 * (3 - i));
  });
  return [24, 16, 8, 0].map((shift) => Math.floor(number / 2 ** shift) % 256).join(".");
}

// Expand an IPv6 address (possibly with a dotted IPv4 tail) to 8 hextets.
export function ipv6Hextets(ip) {
  let text = ip.split("%")[0];
  const tail = text.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const [a, b, c, d] = tail[1].split(".").map(Number);
    text = text.slice(0, -tail[1].length) + `${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const [head, rest] = text.split("::");
  const left = head ? head.split(":") : [];
  const right = rest === undefined ? [] : rest ? rest.split(":") : [];
  const fill = rest === undefined ? [] : Array(8 - left.length - right.length).fill("0");
  return [...left, ...fill, ...right].map((h) => parseInt(h, 16));
}

// For IPv4-mapped (::ffff:0:0/96) and NAT64 (64:ff9b::/96), the embedded IPv4.
function embeddedIPv4(ip) {
  const h = ipv6Hextets(ip);
  const mapped = h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff;
  const nat64 = h[0] === 0x64 && h[1] === 0xff9b && h.slice(2, 6).every((x) => x === 0);
  if (!mapped && !nat64) return null;
  return [h[6] >> 8, h[6] & 255, h[7] >> 8, h[7] & 255].join(".");
}

export function isPublicAddress(ip) {
  const text = String(ip).replace(/^\[|\]$/g, "");
  let family = isIP(text);
  let address = text;
  if (family === 0) {
    address = inetAton(text);
    if (address === null) return false;
    family = 4;
  }
  if (family === 6) {
    const v4 = embeddedIPv4(address);
    if (v4 !== null) return !blocked.check(v4, "ipv4");
    return globalUnicast.check(address, "ipv6") && !blocked.check(address, "ipv6");
  }
  return !blocked.check(address, "ipv4");
}

function isLocalhostName(host) {
  const name = host.replace(/\.$/, "");
  return name === "localhost" || name.endsWith(".localhost");
}

// c-ares, not getaddrinfo: each query gives up after 2 s instead of tying up
// the libuv thread pool for as long as a slow name server takes.
export const DEFAULT_RESOLVER_OPTIONS = Object.freeze({ timeout: 2000, tries: 1 });

// A lookup(host) built on a dns.promises.Resolver: A then AAAA answers as
// [{ address, family }]. No records of one family (ENODATA) counts as empty;
// any other failure (NXDOMAIN, timeout, SERVFAIL) throws.
export function resolverLookup(resolver) {
  const orEmpty = (pending) =>
    pending.catch((err) => {
      if (err && err.code === "ENODATA") return [];
      throw err;
    });
  return async (host) => {
    const [v4, v6] = await Promise.all([orEmpty(resolver.resolve4(host)), orEmpty(resolver.resolve6(host))]);
    return [...v4.map((address) => ({ address, family: 4 })), ...v6.map((address) => ({ address, family: 6 }))];
  };
}

const defaultLookup = resolverLookup(new dns.promises.Resolver(DEFAULT_RESOLVER_OPTIONS));

export async function resolveTarget(url, lookup = defaultLookup) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, error: ERRORS.scheme };
  }
  if (parsed.protocol !== "https:") return { ok: false, error: ERRORS.scheme };
  if (parsed.username || parsed.password) return { ok: false, error: ERRORS.userinfo };
  const port = parsed.port ? Number(parsed.port) : 443;
  if (!ALLOWED_PORTS.has(port)) return { ok: false, error: ERRORS.port };

  // WHATWG URL already rewrites IPv4 spellings (127.1, 2130706433, 0x7f.1,
  // octal) to dotted quads; IPv6 literals come bracketed.
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  const path = parsed.pathname + parsed.search;
  if (!host || isLocalhostName(host)) return { ok: false, error: ERRORS.notPublic };

  const literalFamily = isIP(host);
  if (literalFamily !== 0) {
    if (!isPublicAddress(host)) return { ok: false, error: ERRORS.notPublic };
    return { ok: true, host, port, path, address: host, family: literalFamily };
  }

  let answers;
  try {
    answers = await lookup(host, { all: true, verbatim: true });
  } catch {
    // ENOTFOUND / EAI_NONAME / ENODATA and any other resolver failure.
    return { ok: false, error: ERRORS.unresolved };
  }
  if (!Array.isArray(answers) || answers.length === 0) return { ok: false, error: ERRORS.unresolved };
  if (!answers.every((a) => isPublicAddress(a.address))) return { ok: false, error: ERRORS.notPublic };
  const [first] = answers;
  return { ok: true, host, port, path, address: first.address, family: first.family };
}
