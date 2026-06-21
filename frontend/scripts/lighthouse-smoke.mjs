import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:4173";
const executablePath =
  process.env.CHROME_PATH ??
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const routes = [
  { name: "home", path: "/" },
  { name: "product detail", path: "/products/sample-product" },
  { name: "cart", path: "/cart" },
  { name: "checkout", path: "/checkout" },
  { name: "dashboard", path: "/admin" },
];

const budgets = {
  domContentLoadedMs: 5_000,
  firstContentfulPaintMs: 3_000,
  largestContentfulPaintMs: 4_000,
};

const browser = await chromium.launch({ executablePath, headless: true });
const failures = [];
const results = [];

try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  for (const route of routes) {
    const page = await context.newPage();
    await page.goto(new URL(route.path, baseUrl).toString(), {
      waitUntil: "networkidle",
    });
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      const paint = performance.getEntriesByType("paint");
      const fcp = paint.find((entry) => entry.name === "first-contentful-paint");
      const lcpEntries = performance.getEntriesByType("largest-contentful-paint");
      const lcp = lcpEntries.at(-1);
      return {
        domContentLoadedMs:
          navigation && "domContentLoadedEventEnd" in navigation
            ? Math.round(navigation.domContentLoadedEventEnd)
            : 0,
        firstContentfulPaintMs: fcp ? Math.round(fcp.startTime) : 0,
        hasMain: document.querySelector("main") !== null,
        largestContentfulPaintMs: lcp ? Math.round(lcp.startTime) : 0,
      };
    });
    results.push({ route: route.name, ...metrics });
    if (!metrics.hasMain) {
      failures.push(`${route.name}: missing main landmark`);
    }
    if (metrics.domContentLoadedMs > budgets.domContentLoadedMs) {
      failures.push(`${route.name}: DOMContentLoaded ${metrics.domContentLoadedMs}ms`);
    }
    if (
      metrics.firstContentfulPaintMs > 0 &&
      metrics.firstContentfulPaintMs > budgets.firstContentfulPaintMs
    ) {
      failures.push(`${route.name}: FCP ${metrics.firstContentfulPaintMs}ms`);
    }
    if (
      metrics.largestContentfulPaintMs > 0 &&
      metrics.largestContentfulPaintMs > budgets.largestContentfulPaintMs
    ) {
      failures.push(`${route.name}: LCP ${metrics.largestContentfulPaintMs}ms`);
    }
    await page.close();
  }
  await context.close();
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error("Lighthouse smoke budgets failed:");
  console.error(JSON.stringify({ failures, results }, null, 2));
  process.exitCode = 1;
} else {
  console.log(`Lighthouse smoke passed for ${routes.length} routes.`);
  console.log(JSON.stringify(results, null, 2));
}
