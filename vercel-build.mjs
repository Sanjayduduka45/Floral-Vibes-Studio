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
fs.writeFileSync(path,html.replace('<title>','<meta name=studio-live><title>'))
const url=process.env.SUPABASE_URL||''
const key=process.env.SUPABASE_PUBLISHABLE_KEY||''
if((url||key)&&(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)))throw Error('Check Supabase URL and publishable key')
fs.cpSync('admin',output+'/admin',{recursive:true})
fs.writeFileSync(output+'/admin/config.js','export const url='+JSON.stringify(url)+',key='+JSON.stringify(key))
const catalog=html.match(/^const baseWorks=(.*)$/m)[1]
const categories=html.match(/^const categories=(.*)$/m)[1]
const defaults={intro:html.match(/<main>.*?<p>(.*?)<\/p>/)[1],story:html.match(/class="story".*?<\/p><p>(.*?)<\/p>/)[1],booking:html.match(/<section id=book>.*?<p>(.*?)<\/p>/)[1],phone:html.match(/defaults=\{phone:'(\d+)'/)[1],instagram:'floralvibe.studio'}
fs.writeFileSync(output+'/admin/catalog.js','export const catalog='+catalog+',categories='+categories+',defaults='+JSON.stringify(defaults)+',reviews='+JSON.stringify(initialReviews))
if(url)for(const file of fs.readdirSync(output))if(/^\d{4}\.webp$/.test(file))fs.unlinkSync(output+'/'+file)
