import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:4173";
const executablePath =
  process.env.CHROME_PATH ??
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const routes = ["/", "/products", "/cart", "/checkout", "/shop"];
const viewports = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 900 },
  { name: "wide", width: 1600, height: 1000 },
];

const browser = await chromium.launch({
  executablePath,
  headless: true,
});
const failures = [];

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport });
    for (const route of routes) {
      await page.goto(new URL(route, baseUrl).toString(), {
        waitUntil: "networkidle",
      });
      const result = await page.evaluate(() => ({
        hasMain: document.querySelector("main") !== null,
        horizontalOverflow:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      if (!result.hasMain || result.horizontalOverflow > 1) {
        failures.push({ route, viewport: viewport.name, ...result });
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
} else {
  console.log(`Responsive smoke passed for ${routes.length * viewports.length} route sizes.`);
}
