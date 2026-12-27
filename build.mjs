import fs from 'node:fs'
fs.mkdirSync('dist/server',{recursive:true})
fs.mkdirSync('dist/.openai',{recursive:true})
fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
const files=Object.fromEntries(fs.readdirSync('public').map(f=>[f,fs.readFileSync('public/'+f,f.endsWith('.webp')?'base64':'utf8')]))
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(files)+';\n'+fs.readFileSync('server.mjs','utf8'))
