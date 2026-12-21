import path from 'node:path'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {fingerprint} from './settings.mjs'
export function initBrain(selected,create=''){
 if(!selected||!path.isAbsolute(selected)||selected.startsWith('\\\\'))throw Error('Select a local directory')
 let root=fs.realpathSync(selected)
 if(!fs.statSync(root).isDirectory()||root.startsWith('\\\\'))throw Error('Invalid location')
 if(create){
   if(typeof create!=='string'||create.length>80||/^[. ]|[. ]$|[\\/:*?"<>|\x00-\x1f]|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(create))throw Error('Invalid Brain name')
   root=path.join(root,create)
   fs.mkdirSync(root)
 }
 if(root===path.parse(root).root)throw Error('Do not index an entire disk')
 const settings=path.join(root,'.cachespark')
 if(!fs.existsSync(settings))fs.mkdirSync(settings)
 if(!fs.lstatSync(settings).isDirectory())throw Error('Unsafe settings directory')
 const file=path.join(settings,'brain.json')
 if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify({format:1,created:new Date().toISOString()},null,2),{flag:'wx'})
 return {base:root,brain:path.basename(root),brainKey:fingerprint(root)}
}
export async function pick(create){
 if(process.platform!=='win32')throw Error('Windows only')
 const exe=path.join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe')
 const command=[
  'Add-Type -AssemblyName System.Windows.Forms',
  '[System.Windows.Forms.Application]::EnableVisualStyles()',
  '$dialog=New-Object System.Windows.Forms.FolderBrowserDialog',
  '$dialog.Description="CacheSpark - '+(create?'Choose a parent folder for the new Brain':'Open folder as a Brain: index Markdown + HTML and create .cachespark')+'"',
  '$dialog.ShowNewFolderButton=$false',
  '$owner=New-Object System.Windows.Forms.Form',
  '$owner.TopMost=$true',
  'if ($dialog.ShowDialog($owner) -eq "OK") { [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($dialog.SelectedPath)) }',
  '$dialog.Dispose()',
  '$owner.Dispose()'
 ].join('\n')
 const {stdout}=await promisify(execFile)(exe,['-NoProfile','-STA','-NonInteractive','-Command',command],{windowsHide:true,timeout:180000})
 return Buffer.from(stdout.trim(),'base64').toString('utf8')
}

// Codex runs the Windows hook in PowerShell, where a quoted path needs &.
export function promptHook(runtime,script,key,windows=process.platform==='win32'){
 if(!/^[0-9a-f]{32}$/.test(key))throw Error('Invalid Brain key')
 const quote=s=>windows?"'"+s.replaceAll('\\','/').replaceAll("'","''")+"'":"'"+s.replaceAll("'","'\\''")+"'"
 const command=(windows?'& ':'')+quote(runtime)+' '+quote(script)+' codex '+key+' --hook'
 return {hooks:{UserPromptSubmit:[{hooks:[{type:'command',command,timeout:10}]}]}}
}
