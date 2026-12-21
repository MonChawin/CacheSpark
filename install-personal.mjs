// Register one local source, preserve unrelated entries and let Codex handle installation.
// This installer never registers hooks as trusted or links any folders.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual} from 'node:util'
const home=os.homedir()
const root=import.meta.dirname
const destination=path.join(home,'.codex','plugins','cachespark')
const file=path.join(home,'.agents','plugins','marketplace.json')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const data=fs.existsSync(file)?read(file):{name:'cachespark-personal',interface:{displayName:'Personal · CacheSpark'},plugins:[]}
const entry=read(path.join(root,'.agents','plugins','marketplace.json')).plugins[0]
entry.source.path='./.codex/plugins/cachespark'
if(!/^[a-z0-9][a-z0-9-]*$/i.test(data.name)||!Array.isArray(data.plugins))throw Error('Check your personal marketplace format')
const previous=data.plugins.find(p=>p.name===entry.name)
if(previous&&!isDeepStrictEqual(entry,previous))throw Error('Existing CacheSpark entry differs; review it manually')
if(fs.existsSync(destination)){
 if(!previous||fs.lstatSync(destination).isSymbolicLink()||read(path.join(destination,'plugin.json')).homepage!=='https://github.com/MonChawin/CacheSpark')throw Error('Refusing to replace another plugin')
 fs.renameSync(destination,destination+'.backup-'+Date.now())
}
fs.mkdirSync(path.dirname(file),{recursive:true})
fs.cpSync(path.join(root,'plugins','cachespark'),destination,{recursive:true,errorOnExist:true,force:false})
if(!previous){
 data.plugins.push(entry)
 if(fs.existsSync(file))fs.copyFileSync(file,file+'.backup-'+Date.now(),fs.constants.COPYFILE_EXCL)
 const tmp=file+'.'+process.pid
 fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600})
 fs.renameSync(tmp,file)
}
const result=spawnSync('codex',['plugin','add',entry.name+'@'+data.name],{stdio:'inherit',windowsHide:true,cwd:home})
if(result.error||result.status)throw Error('Marketplace created. Restart the desktop app and install CacheSpark from Personal.')
console.log('Restart the desktop app. Review CacheSpark in Settings > Hooks. Approve project folders individually.')
