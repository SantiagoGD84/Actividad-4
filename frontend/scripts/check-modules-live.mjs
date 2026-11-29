import { chromium } from "playwright";

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.on("console",message=>console.log("CONSOLE",message.type(),message.text()));
page.on("pageerror",error=>console.log("PAGEERROR",error.message));
page.on("response",response=>{
  if(response.url().includes("/api/")) console.log("HTTP",response.status(),new URL(response.url()).pathname);
});

await page.goto("http://localhost:5173/login",{waitUntil:"networkidle"});
await page.getByRole("button",{name:"Ingresar"}).click();
await page.waitForURL("**/dashboard");

for(const path of ["productos","lotes","usuarios","alertas","reportes","movimientos"]){
  await page.goto(`http://localhost:5173/${path}`,{waitUntil:"networkidle"});
  await page.waitForTimeout(1500);
  const title=await page.locator(".topbar h1").textContent().catch(()=> "");
  const rows=await page.locator("tbody tr").count();
  const text=(await page.locator("body").innerText()).slice(0,500);
  console.log("MODULE",path,"TITLE",title,"ROWS",rows,"TEXT",text.replace(/\n/g," | "));
  await page.screenshot({path:`../docs/evidencias/live-${path}.png`,fullPage:true});
}

await browser.close();
