import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const evidence = "../docs/evidencias";

await page.goto("http://localhost:5173/login", { waitUntil: "networkidle" });
await page.screenshot({ path: `${evidence}/01-login.png`, fullPage: true });

await page.getByRole("button", { name: "Ingresar" }).click();
await page.waitForURL("**/dashboard");
await page.waitForTimeout(1200);
await page.screenshot({ path: `${evidence}/02-dashboard.png`, fullPage: true });

for (const [path, name] of [
  ["productos", "03-productos"],
  ["lotes", "04-lotes"],
  ["movimientos", "05-movimientos"],
  ["alertas", "06-alertas"],
  ["reportes", "07-reportes"],
  ["usuarios", "08-usuarios"]
]) {
  await page.goto(`http://localhost:5173/${path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${evidence}/${name}.png`, fullPage: true });
}

await page.goto("http://localhost:3000/api-docs", { waitUntil: "networkidle" });
await page.waitForTimeout(700);
await page.screenshot({ path: `${evidence}/09-swagger.png`, fullPage: true });

await browser.close();
