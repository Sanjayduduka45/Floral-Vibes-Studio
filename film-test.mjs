import assert from 'node:assert/strict'
import {mountFilms} from './dist/site/admin/live.js'
let animations=0,observer
class Element {
 children=[]
 readyState=2
 paused=true
 currentTime=0
 append(...nodes){for(const n of nodes){this.children.push(n);n.parentNode=this;n.isConnected=true}}
 getContext(){return {drawImage(){}}}
 setAttribute(){}
 remove(){this.isConnected=false}
 animate(){animations++;return {}}
 after(controls){this.controls=controls}
 querySelector(name){return this[name]??=new Element()}
 getBoundingClientRect(){return {bottom:500}}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}
globalThis.window=globalThis
globalThis.IntersectionObserver=class{constructor(fn){observer=fn}observe(){}}
globalThis.document={createElement:()=>new Element()}
globalThis.matchMedia=()=>({matches:false})
function setup(items){
 const section=new Element(),stage=section.querySelector('.films')
 Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,set(){this.firstChild={};this.lastChild={}}})
 mountFilms(section,items)
 observer([{isIntersecting:true,intersectionRatio:.8}])
 return stage
}
const sample={title:'Film',path:'6544307a-2dc1-45e7-939c-6bda76130d18.mp4'}
const one=setup([sample]),film=one.children[0].children[0]
assert.equal(film.paused,false)
film.currentTime=2.65;film.ontimeupdate()
film.currentTime=3.65;film.ontimeupdate()
assert.equal(animations,3)
assert.match(one.controls.output.textContent,/Jasmine/)
one.controls.lastChild.onclick()
assert.equal(film.currentTime,6.3)
one.ontouchstart({touches:[{clientX:50,clientY:220}]})
one.ontouchend({changedTouches:[{clientX:190,clientY:225}]})
assert.equal(film.currentTime,3.6)
const many=setup([sample,{title:'Second',path:'other.mp4'}])
many.children[0].children[0].onended()
assert.equal(many.children[0].hidden,true)
assert.equal(many.children[1].children[0].paused,false)
observer([{isIntersecting:false,intersectionRatio:0}])
assert.equal(many.children[1].children[0].paused,true)
console.log('Scene slides, swiping, next video and offscreen pause passed')
