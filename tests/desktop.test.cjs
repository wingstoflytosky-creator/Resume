const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
const {local,external,config,composeArgs}=require("../desktop.cjs");
test("navigation rejects deceptive origins",()=>{assert(local("http://127.0.0.1:37831/builder/a"));assert(!local("http://127.0.0.1:37831.evil.example"));assert(!local("https://127.0.0.1:37831"));assert(!external("javascript:alert(1)"));assert(external("https://devilsbookmark.com/"));});
test("secrets are generated once and retained",()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),"resume-"));try{const f=config(dir);const a=fs.readFileSync(f,"utf8");assert.equal(a,fs.readFileSync(config(dir),"utf8"));const values=a.trim().split("\n").map(x=>x.split("=")[1]);assert.equal(new Set(values).size,3);assert(values.every(x=>/^[a-f0-9]{64}$/.test(x)));assert(composeArgs(dir,"compose.yml","stop").includes("stop"));}finally{fs.rmSync(dir,{recursive:true,force:true});}});
