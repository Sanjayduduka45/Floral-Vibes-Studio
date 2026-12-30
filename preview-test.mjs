import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import media from './api/media.mjs'
let hidden=false
global.fetch=async url=>{
 if(url.includes('fvs_media'))return Response.json([{hidden}])
 if(hidden)return new Response(null,{status:403})
 return new Response(await readFile('public/7498.webp'),{headers:{'content-type':'image/webp'}})
}
async function get(file,w){
 const res={headers:{},statusCode:200,setHeader(key,value){this.headers[key]=value},end(data){this.data=data}}
 await media({method:'GET',headers:{},query:{file,w}},res)
 assert.match(res.headers['Cache-Control'],/no-store/)
 return res
}
let total=0,small=0
const items=['7498','7490','7500','7493','7494','7485']
for(const id of items){
 const name=id+'.webp'
 const original=await readFile('public/'+name)
 const result=await get(name,'400')
 assert(result.data.length<original.length)
 assert.deepEqual((await get(name)).data,original)
 total+=original.length
 small+=result.data.length
}
const upload='01234567-89ab-cdef-0123-456789abcdef.webp'
assert((await get(upload,'400')).data.length>0)
hidden=true
for(const name of ['7498.webp',upload])assert.equal((await get(name,'400')).statusCode,404)
console.log({total,small})
