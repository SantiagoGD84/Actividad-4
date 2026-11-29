import { chromium } from "playwright";

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on("console",message=>console.log("CONSOLE",message.type(),message.text()));
page.on("pageerror",error=>console.log("PAGEERROR",error.message));
page.on("response",response=>{if(response.url().includes("/api/products")) console.log("API",response.status(),response.url());});
await page.goto("http://localhost:5173/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:"Ingresar"}).click();
await page.waitForURL("**/dashboard");
await page.goto("http://localhost:5173/productos",{waitUntil:"networkidle"});
await page.waitForTimeout(2000);
console.log("ROWS",await page.locator("tbody tr").count());
console.log("TEXT",await page.locator("body").innerText());
await page.screenshot({path:"../docs/evidencias/diagnostico-productos.png",fullPage:true});
await browser.close();
