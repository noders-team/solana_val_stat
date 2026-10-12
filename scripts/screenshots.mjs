// Screenshots of each route at 375 px and 1440 px (spec 11.3). It starts no server.
// Run: npx -y -p playwright@1 node scripts/screenshots.mjs [baseUrl]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

// `npx -p playwright@1` puts the package in a cache dir that is only on PATH, and ES module
// imports do not search PATH, so fall back to the node_modules next to that .bin dir.
async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch {
    for (const dir of (process.env.PATH ?? "").split(":")) {
      if (!dir.endsWith(join("node_modules", ".bin"))) continue;
      try {
        return createRequire(join(dir, "..", "x.js"))("playwright").chromium;
      } catch {}
    }
    throw new Error("Cannot find playwright. Run: npx -y -p playwright@1 node scripts/screenshots.mjs");
  }
}
const chromium = await loadChromium();

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const widths = [375, 1440];

async function getJson(path) {
  try {
    const res = await fetch(`${base}${path}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const validators = await getJson("/api/validators?network=mainnet");
const pools = await getJson("/api/pools");
const identity = validators?.validators?.[0]?.nodePubkey;
const pool = pools?.catalogue?.[0]?.pool;

const routes = [
  ["mainnet", "/mainnet"],
  ["validators", "/mainnet/validators"],
  identity ? ["validator", `/mainnet/validator/${identity}`] : null,
  ["pools", "/mainnet/pools"],
  pool ? ["pool-detail", `/mainnet/pools/${pool}`] : null,
  ["tools", "/mainnet/tools"],
  ["validator-lookup", "/mainnet/tools/validator-lookup"],
  ["rpc-snapshots", "/mainnet/rpc-snapshots"],
  ["testnet", "/testnet"],
].filter(Boolean);
if (!identity) console.warn("No validator found: skipping the validator route");
if (!pool) console.warn("No pool found: skipping the pool route");

mkdirSync("screenshots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
let problems = 0;
for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  for (const [name, path] of routes) {
    const page = await context.newPage();
    try {
      await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 30_000 });
    } catch (error) {
      console.warn(`${path} @${width}: ${error.name} (continuing)`);
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) {
      problems += 1;
      console.log(`HORIZONTAL SCROLL ${path} @${width}`);
    }
    await page.screenshot({ path: `screenshots/${name}-${width}.png`, fullPage: true });
    await page.close();
  }
  await context.close();
}
await browser.close();
console.log(problems === 0 ? "No horizontal scroll problems." : `${problems} horizontal scroll problem(s).`);
