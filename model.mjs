import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
const url='https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/resolve/2c4055b12046f11709e9df2c122e59ffbdc2f900/'
const files={
 'config.json':'05B570BFF786FAA5C4604152AA16F19F77ED6DFC31E47DD0F3DD987078693AC7',
 'tokenizer_config.json':'3F5961B9AC86288CCCDB97F32FB848D6187C78E1603958C53F3EA1F296B7D8A2',
 'tokenizer.json':'B60B6B43406A48BF3638526314F3D232D97058BC93472FF2DE930D43686FA441',
 'onnx/model_quantized.onnx':'66FC00F5F29AFCAFF34092E1BDD20008CA3918265A82FB9695A551E510CC4EBC'
}
for(const [file,expected] of Object.entries(files)){
 const dest=path.join(import.meta.dirname,'models','cachespark',file)
 const exists=fs.existsSync(dest)
 const data=exists?fs.readFileSync(dest):Buffer.from(await (await fetch(url+file)).arrayBuffer())
 if(createHash('sha256').update(data).digest('hex').toUpperCase()!==expected)throw Error('Unexpected content: '+file)
 if(!exists){
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   fs.writeFileSync(dest,data,{flag:'wx'})
 }
 console.log('Verified',file)
}
