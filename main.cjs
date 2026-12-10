"use strict";
const {app,BrowserWindow,Menu,dialog,nativeTheme,shell} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const {spawn} = require("node:child_process");
const {BASE,delay,local,external,config,composeArgs,docker,localEngine,waitHealth} = require("./desktop.cjs");
const TITLE = "Resume | The Devil's Bookmark";
let win, starting=false, stopping=false, backendStarted=false, readyToQuit=false;
const css=fs.readFileSync(path.join(__dirname,"theme.css"),"utf8");
const dir=()=>path.join(app.getPath("userData"),"engine");
const compose=()=>app.isPackaged?path.join(process.resourcesPath,"compose.yml"):path.join(__dirname,"compose.yml");
const args=(...a)=>composeArgs(dir(),compose(),...a);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function status(message,percent) {
  if (!win || win.isDestroyed()) return Promise.resolve();
  const logo=fs.readFileSync(path.join(__dirname,"assets/logo.png")).toString("base64");
  const html='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><title>Resume</title><style>*{box-sizing:border-box}body{margin:0;background:#08080c;color:#efedf2;font:15px Segoe UI,sans-serif;min-height:100vh;display:grid;place-items:center}main{max-width:520px;width:90%;text-align:center;padding:36px;background:#0f0f17;border:1px solid #2b2b37;border-radius:12px}img{width:90px;height:90px;object-fit:contain}h1{font:34px Georgia,serif;margin:15px 0 4px}small{color:#a6a2b1}p{margin:26px 0 14px;line-height:1.5}progress{width:100%;height:8px;accent-color:#e63946}footer{margin-top:24px;font-size:12px;color:#9996a4}</style></head><body><main><img alt="" src="data:image/png;base64,'+logo+'"><h1>Resume</h1><small>THE DEVIL’S BOOKMARK</small><p role="status">'+esc(message)+'</p><progress max="100" '+(percent==null?'':'value="'+percent+'"')+'></progress><footer>Powered by Reactive Resume · Local desktop edition</footer></main></body></html>';
  return win.loadURL("data:text/html;charset=utf-8,"+encodeURIComponent(html)).catch(()=>{});
}
async function start() {
  if(starting || stopping || !win || win.isDestroyed())return;
  starting=true;
  try {
    await status("Checking local Docker engine…",10);
    config(dir());
    try { await localEngine(); }
    catch(first) {
      const exe=path.join(process.env.ProgramFiles||"C:\\Program Files","Docker","Docker","Docker Desktop.exe");
      if(!fs.existsSync(exe)) throw new Error("Docker Desktop with WSL2 and Linux containers is required. Install it, start it, and retry.");
      await status("Starting Docker Desktop…",20);
      const child=spawn(exe,[],{detached:true,stdio:"ignore",windowsHide:true});child.on("error",()=>{});child.unref();
      let ok=false;
      for(let i=0;i<40&&!stopping;i++){try{await localEngine();ok=true;break;}catch{await delay(3000);}}
      if(!ok)throw new Error("Docker Desktop is not ready. Ensure Linux containers are enabled and the local Docker context is selected.");
    }
    if(stopping)return;
    await status("Preparing the local editor and database. First launch may download container images…",null);
    await docker(args("up","-d","--wait","--wait-timeout","240"),{timeout:1200000});
    backendStarted=true;
    if(stopping)return;
    await status("Checking the local application…",90);
    await waitHealth();
    if(stopping || win.isDestroyed())return;
    await win.loadURL(BASE);
  } catch(e) {
    if(stopping || !win || win.isDestroyed())return;
    await status("The local editor could not start. Use File → Retry startup.",0);
    const result=await dialog.showMessageBox(win,{type:"error",title:TITLE,message:"Resume could not start",detail:(e.stderr||e.message||"Unknown error").slice(-1500),buttons:["Retry","Docker Desktop","Close"],defaultId:0,cancelId:2});
    if(result.response===0){starting=false;return start();}
    if(result.response===1)await shell.openExternal("https://www.docker.com/products/docker-desktop/");
  } finally {starting=false;}
}
function menu(){
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label:"File",submenu:[{label:"Retry startup",click:()=>start()},{label:"Reload editor",accelerator:"Ctrl+R",click:()=>{if(win&&local(win.webContents.getURL()))win.reload();}},{type:"separator"},{role:"quit"}]},
    {role:"editMenu"},
    {label:"View",submenu:[{role:"resetZoom"},{role:"zoomIn"},{role:"zoomOut"},{role:"togglefullscreen"}]},
    {label:"Help",submenu:[{label:"About Resume",click:()=>dialog.showMessageBox(win,{type:"info",title:TITLE,message:TITLE,detail:"Desktop edition 1.0.0\nThe Devil's Bookmark — devilsbookmark.com\nBased on Reactive Resume v6.1.2 by Amruth Pillai (MIT)\nDesktop adaptation with ChatGPT."})},{label:"The Devil's Bookmark",click:()=>shell.openExternal("https://devilsbookmark.com/")},{label:"Upstream documentation",click:()=>shell.openExternal("https://docs.rxresu.me/")}]}
  ]));
}
if(!app.requestSingleInstanceLock())app.quit();
else {
  app.on("second-instance",()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
  app.whenReady().then(()=>{
    nativeTheme.themeSource="dark";
    win=new BrowserWindow({title:TITLE,width:1440,height:900,minWidth:920,minHeight:640,backgroundColor:"#08080c",icon:path.join(__dirname,"assets/logo.png"),webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true,spellcheck:true}});
    win.on("page-title-updated",e=>{e.preventDefault();win.setTitle(TITLE);});
    win.webContents.on("dom-ready",()=>{if(local(win.webContents.getURL()))win.webContents.insertCSS(css,{cssOrigin:"user"}).catch(()=>{});});
    win.webContents.on("will-navigate",(e,url)=>{if(!local(url)){e.preventDefault();if(external(url))shell.openExternal(url);}});
    win.webContents.on("will-redirect",(e,url)=>{if(!local(url)){e.preventDefault();}});
    win.webContents.setWindowOpenHandler(({url})=>{if(local(url)){return {action:"allow",overrideBrowserWindowOptions:{webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}}};}if(external(url))shell.openExternal(url);return {action:"deny"};});
    win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
    menu();start();
  });
  app.on("window-all-closed",()=>app.quit());
  app.on("before-quit",e=>{
    if(readyToQuit)return;
    stopping=true;
    if(!backendStarted && !starting)return;
    e.preventDefault();
    if(readyToQuit)return;
    readyToQuit=true;
    // Keep volumes; stopping only the named local application project.
    localEngine().then(()=>docker(args("stop"),{timeout:30000})).catch(()=>{}).finally(()=>app.quit());
  });
}
