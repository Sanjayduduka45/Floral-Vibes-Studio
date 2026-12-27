import fs from 'node:fs'
import {initialReviews} from './server.mjs'
const output = 'dist/site'
fs.cpSync('public',output,{recursive:true})
const path = output + '/index.html'
const html = fs.readFileSync(path,'utf8')
  .replace(/^const data=await fetch.*$/m, () => 'const data='+JSON.stringify({signed:false,items:[],reviews:initialReviews}).replaceAll('<','\\u003c'))
  .replace('/signin-with-chatgpt?return_to=%2F%23reviews','https://maps.app.goo.gl/UvBB4N6XyMUhPPKE9?g_st=aw')
  .replace('Sign in to rate','Review us on Google Maps')
if(html.includes('signin-with-chatgpt') || html.includes("fetch('/data')") || !html.includes('const data={"signed":false')) throw Error('Check static review integration')
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync(path,html)
