import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {randomBytes,createHash} from 'node:crypto'
export const home=path.resolve(process.env.CACHESPARK_DATA||process.env.ATLAS_DATA||path.join(process.env.LOCALAPPDATA||os.homedir(),'CacheSpark','v3'))
fs.mkdirSync(home,{recursive:true,mode:0o700})
export function fingerprint(root){
 const full=fs.realpathSync(root)
 return createHash('sha256').update(process.platform==='win32'?full.toLowerCase():full).digest('hex').slice(0,32)
}
export function readJSON(file,otherwise={}){
 try{return JSON.parse(fs.readFileSync(path.join(home,file),'utf8'))}catch{return otherwise}
}
export function save(file,data){
 const dest=path.join(home,file)
 fs.writeFileSync(dest+'.new',JSON.stringify(data,null,2),{mode:0o600})
 fs.renameSync(dest+'.new',dest)
}
const secretFile=path.join(home,'client.key')
if(!fs.existsSync(secretFile))fs.writeFileSync(secretFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})
export const secret=fs.readFileSync(secretFile,'utf8')
export const port=Number(process.env.CACHESPARK_PORT||process.env.ATLAS_PORT||8766)
export const origin='http://127.0.0.1:'+port
export const profile=base=>readJSON(fingerprint(base)+'.json')
export const empty=path.join(home,'welcome')
fs.mkdirSync(empty,{recursive:true})
export const initial=process.env.CACHESPARK_ROOT||process.env.ATLAS_ROOT||readJSON('last.json').root||empty
