"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const exec = promisify(execFile);
const BASE = "http://127.0.0.1:37831";
const PROJECT = "devils-resume";
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const local = value => { try { return new URL(value).origin === BASE; } catch { return false; } };
const external = value => { try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password; } catch { return false; } };
function config(dir) {
  fs.mkdirSync(dir, {recursive:true});
  const file = path.join(dir, ".env");
  if (!fs.existsSync(file)) {
    const data = ["DB_PASSWORD","AUTH_SECRET","ENCRYPTION_SECRET"].map(key => key+"="+crypto.randomBytes(32).toString("hex")).join("\n")+"\n";
    fs.writeFileSync(file,data,{flag:"wx",mode:0o600});
  }
  return file;
}
function composeArgs(dir, file, ...args) {
  return ["compose","--project-name",PROJECT,"--project-directory",dir,"--env-file",path.join(dir,".env"),"-f",file,...args];
}
async function docker(args, options={}) {
  return exec("docker",args,{windowsHide:true,timeout:120000,maxBuffer:8*1024*1024,...options});
}
async function localEngine() {
  const {stdout} = await docker(["context","inspect","--format","{{.Endpoints.docker.Host}}"]);
  if (!/^(npipe:\/\/|unix:\/\/)/i.test(stdout.trim())) throw new Error("Select a local Docker Desktop context, not a remote Docker engine.");
  const result = await docker(["info","--format","{{.OSType}}"],{timeout:15000});
  if (result.stdout.trim() !== "linux") throw new Error("Switch Docker Desktop to Linux containers.");
}
async function waitHealth(timeout=120000) {
  const end=Date.now()+timeout;
  do {
    try { const r=await fetch(BASE+"/api/health",{signal:AbortSignal.timeout(5000),redirect:"error"}); if(r.ok)return; } catch {}
    await delay(1500);
  } while(Date.now()<end);
  throw new Error("Local Resume server did not become healthy.");
}
module.exports={BASE,PROJECT,delay,local,external,config,composeArgs,docker,localEngine,waitHealth};
