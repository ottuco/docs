import { test } from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress, resolveTarget, resolverLookup, DEFAULT_RESOLVER_OPTIONS } from "./public-url.mjs";

const NOT_REACHABLE = "This address is not reachable from the internet.";

function fakeLookup(answers) {
  const calls = [];
  const lookup = async (host, options) => {
    calls.push({ host, options });
    const result = answers[host];
    if (result instanceof Error) throw result;
    if (!result) throw Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), { code: "ENOTFOUND" });
    return result;
  };
  lookup.calls = calls;
  return lookup;
}

function noLookup() {
  throw new Error("lookup must not be called");
}

test("http URL rejected", async () => {
  assert.deepEqual(await resolveTarget("http://example.com/hook", noLookup), { ok: false, error: "Use an https:// URL." });
});

test("unparsable URL rejected", async () => {
  assert.deepEqual(await resolveTarget("not a url", noLookup), { ok: false, error: "Use an https:// URL." });
});

test("port 3000 rejected", async () => {
  assert.deepEqual(await resolveTarget("https://example.com:3000/hook", noLookup), { ok: false, error: "Use port 443 or 8443." });
});

test("userinfo rejected", async () => {
  assert.deepEqual(await resolveTarget("https://user:pass@example.com/hook", noLookup), {
    ok: false,
    error: "Remove the user name or password from the URL.",
  });
  assert.deepEqual(await resolveTarget("https://user@example.com/hook", noLookup), {
    ok: false,
    error: "Remove the user name or password from the URL.",
  });
});

test("localhost rejected", async () => {
  for (const url of ["https://localhost/hook", "https://LOCALHOST./hook", "https://api.localhost/hook"]) {
    assert.deepEqual(await resolveTarget(url, noLookup), { ok: false, error: NOT_REACHABLE }, url);
  }
});

test("127.1 / 2130706433 / 0x7f.1 rejected", async () => {
  for (const url of ["https://127.1/", "https://2130706433/", "https://0x7f.1/", "https://017700000001/", "https://0177.0.0.1/"]) {
    assert.deepEqual(await resolveTarget(url, noLookup), { ok: false, error: NOT_REACHABLE }, url);
  }
});

test("numeric spellings judged as the address they mean (inet_aton)", () => {
  for (const spelling of ["127.1", "2130706433", "0x7f.1", "017700000001", "0177.0.0.1", "0x7f000001", "10.1", "0"]) {
    assert.equal(isPublicAddress(spelling), false, spelling);
  }
  assert.equal(isPublicAddress("1572395042"), true); // 93.184.215.34
  assert.equal(isPublicAddress("0x5d.0xb8.0xd7.0x0e"), true); // 93.184.215.14
  assert.equal(isPublicAddress("not-an-ip"), false);
  assert.equal(isPublicAddress("256.1.1.1"), false);
});

test("[::ffff:127.0.0.1] rejected", async () => {
  assert.deepEqual(await resolveTarget("https://[::ffff:127.0.0.1]/", noLookup), { ok: false, error: NOT_REACHABLE });
  assert.equal(isPublicAddress("::ffff:127.0.0.1"), false);
  assert.equal(isPublicAddress("::ffff:7f00:1"), false);
  assert.equal(isPublicAddress("::ffff:93.184.215.14"), true);
});

test("64:ff9b::a9fe:a9fe rejected", async () => {
  assert.deepEqual(await resolveTarget("https://[64:ff9b::a9fe:a9fe]/", noLookup), { ok: false, error: NOT_REACHABLE });
  assert.equal(isPublicAddress("64:ff9b::5db8:d70e"), true);
});

test("169.254.169.254 rejected", async () => {
  assert.deepEqual(await resolveTarget("https://169.254.169.254/latest/meta-data/", noLookup), { ok: false, error: NOT_REACHABLE });
});

test("every listed range is not public", () => {
  const blocked = [
    "0.0.0.0", "0.255.255.255", "10.0.0.1", "100.64.0.1", "100.127.255.255", "127.0.0.1", "169.254.0.1",
    "172.16.0.1", "172.31.255.255", "192.0.0.8", "192.0.2.1", "192.168.1.1", "198.18.0.1", "198.19.255.255",
    "198.51.100.7", "203.0.113.9", "224.0.0.1", "239.255.255.255", "240.0.0.1", "255.255.255.255",
    "::", "::1", "fc00::1", "fdff::1", "fe80::1", "febf::1", "ff02::1", "2001:db8::1",
  ];
  for (const ip of blocked) assert.equal(isPublicAddress(ip), false, ip);
  const allowed = ["93.184.215.14", "8.8.8.8", "100.128.0.1", "172.32.0.1", "198.20.0.1", "2606:4700::1111", "2a00:1450::1"];
  for (const ip of allowed) assert.equal(isPublicAddress(ip), true, ip);
});

test("6to4 2002::/16 rejected", () => {
  assert.equal(isPublicAddress("2002:0a00:0001::1"), false);
  assert.equal(isPublicAddress("2002:5db8:d70e::1"), false);
});

test("2001::/23 rejected (Teredo and IETF protocol assignments)", () => {
  assert.equal(isPublicAddress("2001::1"), false);
  assert.equal(isPublicAddress("2001:1ff:ffff::1"), false);
  assert.equal(isPublicAddress("2001:200::1"), true);
});

test("NAT64 local-use 64:ff9b:1::/48 rejected", () => {
  assert.equal(isPublicAddress("64:ff9b:1::5db8:d70e"), false);
});

test("IPv6 is default-deny outside 2000::/3", () => {
  for (const ip of ["100::1", "fec0::1", "::ffff:0:a00:1", "64:ff9b:1::1", "2002:7f00:1::1", "2001::1", "4000::1", "e000::1"]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  assert.equal(isPublicAddress("2606:4700::1111"), true);
});

test("6to4 relay 192.88.99.0/24 rejected", () => {
  assert.equal(isPublicAddress("192.88.99.1"), false);
  assert.equal(isPublicAddress("192.88.100.1"), true);
});

test("a host resolving to one public and one 10.x address rejected", async () => {
  const lookup = fakeLookup({
    "mixed.example": [
      { address: "93.184.215.14", family: 4 },
      { address: "10.0.0.5", family: 4 },
    ],
  });
  assert.deepEqual(await resolveTarget("https://mixed.example/hook", lookup), { ok: false, error: NOT_REACHABLE });
});

test("a host resolving to 93.184.215.14 accepted and pinned", async () => {
  const lookup = fakeLookup({
    "merchant.example": [
      { address: "93.184.215.14", family: 4 },
      { address: "2606:2800:21f:cb07:6820:80da:af6b:8b2c", family: 6 },
    ],
  });
  assert.deepEqual(await resolveTarget("https://merchant.example/webhooks/ottu?x=1#frag", lookup), {
    ok: true,
    host: "merchant.example",
    port: 443,
    path: "/webhooks/ottu?x=1",
    address: "93.184.215.14",
    family: 4,
  });
  assert.deepEqual(lookup.calls, [{ host: "merchant.example", options: { all: true, verbatim: true } }]);
});

test("port 8443 accepted, explicit 443 accepted", async () => {
  const lookup = fakeLookup({ "merchant.example": [{ address: "93.184.215.14", family: 4 }] });
  const r8443 = await resolveTarget("https://merchant.example:8443/", lookup);
  assert.equal(r8443.ok, true);
  assert.equal(r8443.port, 8443);
  const r443 = await resolveTarget("https://merchant.example:443/", lookup);
  assert.equal(r443.port, 443);
});

test("a public IP literal is accepted without lookup", async () => {
  assert.deepEqual(await resolveTarget("https://93.184.215.14/hook", noLookup), {
    ok: true,
    host: "93.184.215.14",
    port: 443,
    path: "/hook",
    address: "93.184.215.14",
    family: 4,
  });
  const v6 = await resolveTarget("https://[2606:4700::1111]/", noLookup);
  assert.equal(v6.ok, true);
  assert.equal(v6.address, "2606:4700::1111");
  assert.equal(v6.family, 6);
});

test('NXDOMAIN gives "The host name does not resolve."', async () => {
  const resolveError = { ok: false, error: "The host name does not resolve." };
  assert.deepEqual(await resolveTarget("https://missing.example/", fakeLookup({})), resolveError);
  for (const code of ["EAI_NONAME", "ENODATA", "ESERVFAIL"]) {
    const lookup = fakeLookup({ "x.example": Object.assign(new Error(code), { code }) });
    assert.deepEqual(await resolveTarget("https://x.example/", lookup), resolveError, code);
  }
  assert.deepEqual(await resolveTarget("https://empty.example/", fakeLookup({ "empty.example": [] })), resolveError);
});

// The default lookup: c-ares A + AAAA queries with a short timeout.
function fakeResolver(answers) {
  const answer = (rrtype) => async (host) => {
    const result = answers[host]?.[rrtype];
    if (result instanceof Error) throw result;
    if (result === undefined) throw Object.assign(new Error(`query ENOTFOUND ${host}`), { code: "ENOTFOUND" });
    return result;
  };
  return { resolve4: answer("A"), resolve6: answer("AAAA") };
}
const noData = () => Object.assign(new Error("ENODATA"), { code: "ENODATA" });

test("the resolver lookup returns A then AAAA answers in the guard's shape", async () => {
  const lookup = resolverLookup(
    fakeResolver({ "m.example": { A: ["93.184.215.14"], AAAA: ["2606:2800:21f:cb07:6820:80da:af6b:8b2c"] } })
  );
  assert.deepEqual(await lookup("m.example"), [
    { address: "93.184.215.14", family: 4 },
    { address: "2606:2800:21f:cb07:6820:80da:af6b:8b2c", family: 6 },
  ]);
  const r = await resolveTarget("https://m.example/hook", lookup);
  assert.equal(r.ok, true);
  assert.equal(r.address, "93.184.215.14");
});

test("ENODATA on one family counts as empty", async () => {
  const v6only = resolverLookup(fakeResolver({ "v6.example": { A: noData(), AAAA: ["2606:4700::1111"] } }));
  assert.deepEqual(await resolveTarget("https://v6.example/", v6only), {
    ok: true,
    host: "v6.example",
    port: 443,
    path: "/",
    address: "2606:4700::1111",
    family: 6,
  });
  const v4only = resolverLookup(fakeResolver({ "v4.example": { A: ["93.184.215.14"], AAAA: noData() } }));
  assert.equal((await resolveTarget("https://v4.example/", v4only)).address, "93.184.215.14");
});

test("the resolver lookup still judges every address", async () => {
  const lookup = resolverLookup(fakeResolver({ "mix.example": { A: ["93.184.215.14"], AAAA: ["fd00::1"] } }));
  assert.deepEqual(await resolveTarget("https://mix.example/", lookup), { ok: false, error: NOT_REACHABLE });
});

test("both families empty, NXDOMAIN or a timeout gives does-not-resolve", async () => {
  const resolveError = { ok: false, error: "The host name does not resolve." };
  const timeout = Object.assign(new Error("ETIMEOUT"), { code: "ETIMEOUT" });
  const lookup = resolverLookup(
    fakeResolver({
      "empty.example": { A: noData(), AAAA: noData() },
      "slow.example": { A: timeout, AAAA: noData() },
    })
  );
  for (const host of ["empty.example", "missing.example", "slow.example"]) {
    assert.deepEqual(await resolveTarget(`https://${host}/`, lookup), resolveError, host);
  }
});

test("the default lookup is a c-ares resolver with a 2 s timeout and one try", () => {
  assert.equal(DEFAULT_RESOLVER_OPTIONS.timeout, 2000);
  assert.equal(DEFAULT_RESOLVER_OPTIONS.tries, 1);
});
