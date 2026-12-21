import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {origin} from './settings.mjs'
const url=origin+'/health'
async function ready(){
  try {
    const result=await fetch(url,{signal:AbortSignal.timeout(20000)})
    if(!(await result.text()).includes('CacheSpark V3'))throw Error('CacheSpark port is already in use')
    return true
  }catch(e){if(e.cause?.code==='ECONNREFUSED')return false;throw e}
}
if(!await ready()){
 const proc=spawn(process.execPath,['server.mjs'],{cwd:import.meta.dirname,windowsHide:true,detached:true,stdio:'ignore'})
 proc.unref()
 for(let i=0;i<120;i++){
   await delay(250)
   if(await ready())break
 }
 if(!await ready())throw Error('Could not start CacheSpark. Check Node.js 24 and npm ci in the app folder.')
}
if(!process.argv.includes('--background'))spawn('explorer.exe',[origin+'/'],{windowsHide:true,stdio:'ignore'}).unref()
