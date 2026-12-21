// Render the same vector as the header. The keyline keeps the white mark
// legible on light taskbars; at small sizes boost the spark's narrow tips.
import sharp from 'sharp'
import {readFileSync,writeFileSync} from 'node:fs'
const source=readFileSync(new URL('./cachespark.svg',import.meta.url),'utf8')
const sizes=[16,20,24,32,40,48,64,96,128,256]
const table=Buffer.alloc(6+16*sizes.length)
table.writeUInt16LE(1,2)
table.writeUInt16LE(sizes.length,4)
const images=[]
let offset=table.length
for(const [i,size] of sizes.entries()){
 const weight=size<=24?38:size<=48?27:19
 const svg=source.replace(/<style>[\s\S]*?<\/style>/,'')
  .replace('0 0 720 720','-28 -28 776 776')
  .replace('fill="currentColor"','fill="white" stroke="black" stroke-linejoin="round" stroke-width="'+weight+'"')
  .replaceAll('349',String(349-Math.ceil(weight/2)))
 const png=await sharp(Buffer.from(svg),{density:144}).resize(size,size).png().toBuffer()
 const p=6+16*i
 table[p]=table[p+1]=size%256
 table.writeUInt16LE(1,p+4)
 table.writeUInt16LE(32,p+6)
 table.writeUInt32LE(png.length,p+8)
 table.writeUInt32LE(offset,p+12)
 offset+=png.length
 images.push(png)
}
writeFileSync(new URL('./CacheSpark.ico',import.meta.url),Buffer.concat([table,...images]))
