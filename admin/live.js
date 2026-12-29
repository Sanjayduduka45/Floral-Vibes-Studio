import {configured,mediaUrl,readStudio,request} from './client.js'
export async function liveStudio(){
 if(!configured)return {}
 try{
  const signal=AbortSignal.timeout(4500)
  const [{settings,media},reviews]=await Promise.all([readStudio(null,signal),request('/rest/v1/fvs_reviews?select=*&order=created_at.desc,id.asc',{signal}).catch(()=>null)])
  if(media.some(m=>m.id==='7503'&&m.hidden))document.querySelector('.arch img').src='/varmala.webp'
  const photos=media.filter(m=>m.kind==='photo')
  const urls=new Map(photos.filter(m=>m.path).map(m=>[m.id,mediaUrl(m.path)]))
  const videos=media.filter(m=>m.kind==='video'&&!m.hidden)
  if(videos.length){
   const section=document.createElement('section')
   section.id='videos'
   section.innerHTML='<div class="tag">Studio films</div><h2>Flowers in <i>motion</i></h2><div class="films"></div>'
   for(const item of videos){
    const figure=document.createElement('figure'),video=document.createElement('video'),caption=document.createElement('figcaption')
    video.controls=true
    video.playsInline=true
    video.preload='metadata'
    if(item.path==='6544307a-2dc1-45e7-939c-6bda76130d18.mp4')video.poster='/hero.webp'
    video.src=mediaUrl(item.path)
    video.setAttribute('aria-label',item.title)
    caption.textContent=item.title
    video.onplay=()=>section.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause()})
    figure.append(video,caption)
    section.lastChild.append(figure)
   }
   document.querySelector('#work').after(section)
   const menuLink=document.querySelector('header nav a[href="#videos"]')
   if(menuLink)menuLink.hidden=false
   const a=document.createElement('a')
   a.href='#videos'
   a.textContent='Watch videos'
   a.className='link'
   document.querySelector('#work h2').after(a)
  }
  if(settings){
   document.querySelector('.story p:nth-of-type(2)').textContent=settings.story
   document.querySelector('#book p').textContent=settings.booking
   document.querySelector('#contactNo').textContent='+91 '+settings.phone.replace(/(....)(...)(...)/,'$1 $2 $3')
   for(const a of document.querySelectorAll('a[href*="instagram.com/"]'))a.href='https://www.instagram.com/'+encodeURIComponent(settings.instagram)+'/'
  }
  return {settings,reviews,urls,items:photos.map(m=>({...m,upload:!!m.path}))}
 }catch(error){console.warn('Using bundled studio collection.',error.message);return {}}
}
