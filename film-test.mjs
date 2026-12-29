import assert from 'node:assert/strict'
import {mountFilms} from './dist/site/admin/live.js'
let observe,reduced=false
class Element{
 children=[]
 style={setProperty(){}}
 classList={add(){}}
 paused=true
 showModal(){this.open=true}
 close(){this.open=false;this.onclose()}
 removeAttribute(key){delete this[key]}
 load(){}
 append(...nodes){this.children.push(...nodes)}
 after(button){this.button=button}
 setAttribute(name,value){this[name]=value}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
globalThis.location={origin:'https://example.com'}
globalThis.document={body:new Element(),addEventListener(){},createElement:()=>new Element()}
globalThis.matchMedia=()=>({matches:reduced,addEventListener(){}})
globalThis.IntersectionObserver=class{constructor(callback){observe=callback}observe(){}}
const sample={path:'6544307a-2dc1-45e7-939c-6bda76130d18.mp4',title:'Studio'}
const upload={path:'test.mp4',title:'New design'}
for(const [items,n] of [[[sample],3],[[upload,sample],4],[[upload],1]]){
 const stage=new Element()
 mountFilms({querySelector:()=>stage},items)
 const [track]=stage.children
 assert.equal(track.children.length,2)
 assert.equal(track.children[1]['aria-hidden'],'true')
 for(const set of track.children)assert.equal(set.children.length,n)
 const open=track.children[0].children[0].children[0]
 const video=open.children[0]
 const second=track.children[1].children[0].children[0].children[0]
 const viewer=document.body.children.at(-1)
 const [close,full,title,enquire]=viewer.children
 observe([stage,video,second].map(target=>({target,isIntersecting:true})))
 assert.equal(track.style.animationPlayState,reduced?'paused':'running')
 assert.equal(video.paused,reduced)
 open.onpointerenter({pointerType:"touch"})
 assert.equal(video.paused,reduced)
 open.onpointerenter({pointerType:"mouse"})
 assert.equal(video.paused,reduced)
 assert.equal(track.style.animationPlayState,"paused")
 open.onpointerleave({pointerType:"mouse"})
 assert.equal(video.paused,reduced)
 assert.equal(track.style.animationPlayState,reduced?"paused":"running")
 assert(video.muted&&video.playsInline)
 if(items[0]===sample){
  video.currentTime=2.9
  video.ontimeupdate()
  assert.equal(video.currentTime,0)
 }
 const tap=track.children[1].children.at(-1).children[0]
 tap.onclick()
 assert.equal(title.textContent,items.at(-1).title)
 assert(decodeURIComponent(enquire.href).includes('https://example.com/#videos'))
 assert(viewer.open&&full.controls&&full.playsInline&&!full.paused)
 assert.equal(full.src,'/api/media?file='+items.at(-1).path)
 assert(video.paused&&second.paused)
 assert.equal(track.style.animationPlayState,'paused')
 close.onclick()
 assert(!viewer.open&&full.paused&&!full.src)
 assert.equal(video.paused,reduced)
 assert.equal(track.style.animationPlayState,reduced?'paused':'running')
 stage.button.onclick()
 open.onclick()
 assert.equal(full.src,'/api/media?file='+items[0].path)
 viewer.close()
 assert.equal(video.paused,!reduced)
 open.onpointerenter({pointerType:"mouse"})
 assert.equal(video.paused,!reduced)
 assert.equal(track.style.animationPlayState,"paused")
 open.onpointerleave({pointerType:"mouse"})
 assert.equal(video.paused,!reduced)
 observe([{target:stage,isIntersecting:false}])
 assert(video.paused)
 assert.equal(track.style.animationPlayState,'paused')
 reduced=true
}
console.log('Continuous film strip, scene loop, reduced motion and pause passed')
