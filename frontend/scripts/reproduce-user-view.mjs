import { chromium } from "playwright";

const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();

page.on("console",message=>console.log("CONSOLE",message.type(),message.text()));
page.on("pageerror",error=>console.log("PAGEERROR",error.message));
page.on("requestfailed",request=>console.log("FAILED",request.url(),request.failure()?.errorText));
page.on("response",response=>{
  if(response.url().includes("/api/")) console.log("HTTP",response.status(),response.url());
});

await page.goto("http://localhost:5173/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:"Ingresar"}).click();
await page.waitForURL("**/dashboard");
await page.goto("http://localhost:5173/productos",{waitUntil:"networkidle"});
await page.reload({waitUntil:"networkidle"});
await page.waitForTimeout(3000);
console.log("BODY",await page.locator("body").innerText());
console.log("CARDS",await page.locator(".card").count(),"ROWS",await page.locator("tbody tr").count());
await page.screenshot({path:"../docs/evidencias/reproduccion-usuario.png",fullPage:true});

await browser.close();
