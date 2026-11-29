import { chromium } from "playwright";

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on("console",message=>console.log("CONSOLE",message.type(),message.text()));
page.on("pageerror",error=>console.log("PAGEERROR",error.message));
page.on("requestfailed",request=>console.log("REQUESTFAILED",request.url(),request.failure()?.errorText));

await page.goto("http://localhost:5173/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:"Ingresar"}).click();
await page.waitForURL("**/dashboard");
for(const path of ["productos","lotes","movimientos","alertas","reportes","usuarios"]){
  await page.goto(`http://localhost:5173/${path}`,{waitUntil:"networkidle"});
  await page.waitForTimeout(1000);
  console.log("MODULE",path,"URL",page.url(),"BODY",await page.locator("body").innerText().then(t=>t.slice(0,160)));
}
await browser.close();
