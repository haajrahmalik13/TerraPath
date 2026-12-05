import { useEffect, useRef } from 'react'

const home = { x: 435, y: 239, w: 718, h: 430 }
type Camera = { x: number; y: number; z: number }
const initial: Camera = { x: home.x, y: home.y, z: 1 }
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

export function useDistrictCamera() {
  const svg = useRef<SVGSVGElement>(null)
  const overview = useRef<SVGRectElement>(null)
  const current = useRef(initial)
  const target = useRef(initial)
  const frame = useRef(0)
  const moved = useRef(false)

  useEffect(() => {
    const node = svg.current!
    let drag: { x:number; y:number; camera:Camera; id:number } | null = null
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function draw(c: Camera) {
      const w = home.w/c.z, h = home.h/c.z
      const box = [c.x-w/2, c.y-h/2,w,h]
      node.setAttribute('viewBox',box.join(' '))
      ;['x','y','width','height'].forEach((attr,i)=>overview.current?.setAttribute(attr,String(box[i])))
    }
    function animate() {
      const a=current.current,b=target.current
      const settled = Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+100*Math.abs(a.z-b.z)<.04
      current.current = settled || reduced.matches ? b : {x:a.x+(b.x-a.x)*.3,y:a.y+(b.y-a.y)*.3,z:a.z+(b.z-a.z)*.3}
      draw(current.current)
      frame.current=current.current===b ? 0 : requestAnimationFrame(animate)
    }
    function move(c:Camera, instant=false) {
      const maxX=home.w*(1-1/c.z)/2+72, maxY=home.h*(1-1/c.z)/2+65
      target.current={...c,x:clamp(c.x,home.x-maxX,home.x+maxX),y:clamp(c.y,home.y-maxY,home.y+maxY)}
      if(instant){cancelAnimationFrame(frame.current);frame.current=0;current.current=target.current;draw(current.current)}
      else if(!frame.current) animate()
    }
    function zoom(factor:number,p?:DOMPoint) {
      const a=current.current,z=clamp(target.current.z*factor,.92,4)
      const anchor=p??new DOMPoint(a.x,a.y)
      move({z,x:anchor.x+(a.x-anchor.x)*a.z/z,y:anchor.y+(a.y-anchor.y)*a.z/z})
    }
    function wheel(e:WheelEvent) {
      e.preventDefault()
      const transform=node.getScreenCTM()
      if(!transform)return
      // Chrome sends trackpad pinch as ctrl+wheel. A forced mode also supports fine-scroll mice.
      const mode=node.dataset.wheel
      const wheelZoom=e.ctrlKey||e.metaKey||e.altKey||mode==='zoom'||
        (mode!=='pan' && (e.deltaMode!==0 || (e.deltaX===0 && Math.abs(e.deltaY)>=50 && Number.isInteger(e.deltaY))))
      if(wheelZoom) {
        const delta=e.deltaY*(e.deltaMode===1?16:1)
        zoom(Math.exp(-clamp(delta,-140,140)*(e.ctrlKey?.012:.003)),new DOMPoint(e.clientX,e.clientY).matrixTransform(transform.inverse()))
      } else move({...target.current,x:target.current.x+e.deltaX/transform.a,y:target.current.y+e.deltaY/transform.a})
    }
    function down(e:PointerEvent){if(e.button!==0)return; moved.current=false; move(current.current,true)
      drag={x:e.clientX,y:e.clientY,camera:current.current,id:e.pointerId};node.focus({preventScroll:true})}
    function pan(e:PointerEvent){if(!drag||drag.id!==e.pointerId)return
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(!moved.current&&Math.hypot(dx,dy)<5)return
      moved.current=true;node.setPointerCapture(e.pointerId)
      const scale=node.getScreenCTM()?.a??1
      move({...drag.camera,x:drag.camera.x-dx/scale,y:drag.camera.y-dy/scale},true)
    }
    function up(){drag=null}
    function key(e:KeyboardEvent){
      if(e.metaKey||e.ctrlKey||e.altKey||e.target instanceof HTMLInputElement)return
      const k=e.key.toLowerCase(),step=35/target.current.z
      const shifts: Record<string,[number,number]>={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]}
      if(shifts[k]){const [x,y]=shifts[k];move({...target.current,x:target.current.x+x*step,y:target.current.y+y*step})}
      else if(k==='+'||k==='=')zoom(1.25)
      else if(k==='-')zoom(.8)
      else if(k==='r')move(initial,true)
      else return
      e.preventDefault()
    }
    function command(e:Event){
      const cmd=(e as CustomEvent<string>).detail
      if(cmd==='in'||cmd==='out')zoom(cmd==='in'?1.25:.8)
      else move(initial,true)
    }
    function focus(e:MouseEvent){const matrix=node.getScreenCTM();if(!matrix)return
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());move({x:pt.x,y:pt.y,z:Math.min(4,Math.max(2,target.current.z*1.25))})}
    node.addEventListener('dblclick',focus)
    draw(current.current)
    node.addEventListener('wheel',wheel,{passive:false})
    node.addEventListener('pointerdown',down);node.addEventListener('pointermove',pan)
    node.addEventListener('pointerup',up);node.addEventListener('pointercancel',up)
    node.addEventListener('keydown',key);node.addEventListener('camera',command)
    return ()=>{node.removeEventListener('dblclick',focus);cancelAnimationFrame(frame.current);frame.current=0
      node.removeEventListener('wheel',wheel);node.removeEventListener('pointerdown',down);node.removeEventListener('pointermove',pan)
      node.removeEventListener('pointerup',up);node.removeEventListener('pointercancel',up);node.removeEventListener('keydown',key);node.removeEventListener('camera',command)}
  },[])
  return {svg,overview,moved,command:(detail:string)=>svg.current?.dispatchEvent(new CustomEvent('camera',{detail}))}
}
