import { chromium } from "playwright";

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:4173";
const executablePath =
  process.env.CHROME_PATH ??
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const flows = [
  { name: "guest storefront", path: "/", requiresMain: true },
  { name: "guest catalog", path: "/products", requiresMain: true },
  { name: "guest cart", path: "/cart", requiresMain: true },
  { name: "stripe checkout entry", path: "/checkout", requiresMain: true },
  { name: "order realtime surface", path: "/orders", requiresMain: true },
  { name: "shop staff dashboard", path: "/shop", requiresMain: true },
  { name: "admin dashboard", path: "/admin", requiresMain: true },
];

const browser = await chromium.launch({ executablePath, headless: true });
const failures = [];

try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  for (const flow of flows) {
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    await page.goto(new URL(flow.path, baseUrl).toString(), {
      timeout: 20_000,
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector("main", { timeout: 10_000 }).catch(() => undefined);
    const result = await page.evaluate(() => ({
      hasMain: document.querySelector("main") !== null,
      hasInteractiveControl:
        document.querySelector("a,button,input,select,textarea") !== null,
      horizontalOverflow:
        document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }));
    if (flow.requiresMain && !result.hasMain) {
      failures.push(`${flow.name}: missing main landmark`);
    }
    if (!result.hasInteractiveControl) {
      failures.push(`${flow.name}: missing interactive control`);
    }
    if (result.horizontalOverflow > 1) {
      failures.push(`${flow.name}: horizontal overflow ${result.horizontalOverflow}px`);
    }
    const unexpectedConsoleErrors = consoleErrors.filter(
      (error) =>
        !error.includes("Clerk") &&
        !error.includes("Failed to load resource") &&
        !error.includes("net::ERR_CONNECTION_REFUSED"),
    );
    if (unexpectedConsoleErrors.length > 0) {
      failures.push(`${flow.name}: console errors ${unexpectedConsoleErrors.join(" | ")}`);
    }
    await page.close();
  }
  await context.close();
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error("Release smoke failed:");
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Release smoke passed for ${flows.length} production flows.`);
}
