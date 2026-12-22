import {editorShape} from './canvas-tools.js';
export const vectorTools = ['line','arrow','polygon','star','pen','pencil'];
export function fromPoints(kind, points, closed = false) {
  const all=points.flatMap(p=>[p,p.in??p,p.out??p]);
  const x = Math.min(...all.map(p=>p.x)), y = Math.min(...all.map(p=>p.y));
  const width = Math.max(1,Math.max(...all.map(p=>p.x))-x), height = Math.max(1,Math.max(...all.map(p=>p.y))-y);
  const normalize=p=>[(p.x-x)/width,(p.y-y)/height];
  return {id:0,kind,name:kind[0].toUpperCase()+kind.slice(1),x,y,width,height,fill:'#1e1e1e',text:'',hidden:false,closed,stroke_width:2,appearance:{opacity:1,corner_radius:0,fill_enabled:closed,stroke_enabled:true,stroke_color:'#1e1e1e'},points:points.map(normalize),handles:points.some(p=>p.in||p.out)?points.map(p=>[normalize(p.in??p),normalize(p.out??p)]):[]};
}
/** Every outline of a vector: the first in the shape itself, then holes and islands. */
export const outlines=shape=>[{points:shape.points,handles:shape.handles??[],closed:!!shape.closed},...shape.subpaths??[]];
/** Anchors of every outline in order. Each records which outline it belongs to. */
export function anchors(shape) {
  const world=p=>({x:shape.x+p[0]*shape.width,y:shape.y+p[1]*shape.height});
  return outlines(shape).flatMap((outline,contour)=>outline.points.map((p,i)=>({...world(p),in:world(outline.handles?.[i]?.[0]??p),out:world(outline.handles?.[i]?.[1]??p),contour})));
}
/** The outline containing an anchor: its first index, anchor count and whether it is closed. */
export function outlineAt(shape,index) {
  let start=0;
  for(const [contour,outline] of outlines(shape).entries()){const count=outline.points.length;if(index<start+count)return {contour,start,count,closed:outline.closed!==false};start+=count;}
  return null;
}
export const anchorCount=shape=>shape?.points?.length?outlines(shape).reduce((n,o)=>n+o.points.length,0):0;
export function reshape(shape, points) {
  const geometry=fromPoints(shape.kind,points,shape.closed),result={...shape,x:geometry.x,y:geometry.y,width:geometry.width,height:geometry.height};
  if(!shape.subpaths?.length)return {...result,points:geometry.points,handles:geometry.handles};
  const source=outlines(shape),parts=source.map((outline,contour)=>{const kept=points.flatMap((p,i)=>(p.contour??0)===contour?[i]:[]);return {points:kept.map(i=>geometry.points[i]),handles:geometry.handles.length?kept.map(i=>geometry.handles[i]):[],closed:outline.closed!==false};}).filter(o=>o.points.length);
  const [first,...subpaths]=parts;
  return {...result,...first,subpaths};
}
export function drawnShape(kind, start, end, {shiftKey=false,altKey=false}={}) {
  if(['section','slice','comment','annotation','measurement','spec'].includes(kind))return editorShape(kind,start,end);
  let dx=end.x-start.x,dy=end.y-start.y;
  if (shiftKey) {
    if (kind==='line'||kind==='arrow') { const angle=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4, length=Math.hypot(dx,dy); dx=Math.cos(angle)*length; dy=Math.sin(angle)*length; }
    else { const size=Math.max(Math.abs(dx),Math.abs(dy)); dx=(Math.sign(dx)||1)*size; dy=(Math.sign(dy)||1)*size; }
  }
  const a=altKey?{x:start.x-dx,y:start.y-dy}:start,b={x:start.x+dx,y:start.y+dy};
  if (kind==='line'||kind==='arrow') return fromPoints(kind,[a,b]);
  const shape={id:0,kind,name:kind[0].toUpperCase()+kind.slice(1),x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.max(1,Math.abs(b.x-a.x)),height:Math.max(1,Math.abs(b.y-a.y)),fill:kind==='frame'?'#ffffff':'#d9d9d9',text:'',hidden:false};
  if (kind==='polygon'||kind==='star') {
    const count=kind==='star'?10:3;
    shape.closed=true; shape.points=Array.from({length:count},(_,i)=>{const angle=-Math.PI/2+i*Math.PI*2/count,r=kind==='star'&&i%2?.22:.5;return [.5+Math.cos(angle)*r,.5+Math.sin(angle)*r];});
  }
  return shape;
}
export function vectorPath(shape) {
  const world=p=>[shape.x+p[0]*shape.width,shape.y+p[1]*shape.height];
  return outlines(shape).map(({points,handles,closed})=>{
    const nodes=points.map(world);
    let d=`M${nodes[0][0]} ${nodes[0][1]}`;
    for(let i=1;i<nodes.length+(closed!==false?1:0);i++) {
      const j=i%nodes.length,b=nodes[j];
      if(handles?.length){const out=world(handles[i-1][1]),into=world(handles[j][0]);d+=` C${out[0]} ${out[1]} ${into[0]} ${into[1]} ${b[0]} ${b[1]}`;}
      else d+=` L${b[0]} ${b[1]}`;
    }
    return closed!==false?d+' Z':d;
  }).join(' ');
}
export function vectorSvg(shape) {
 const d=vectorPath(shape),a=shape.appearance??{},tips=strokeTips(shape);
 if(!tips.length||a.stroke_enabled===false)return `<path d="${d}" ${paintAttributes(shape)}/>`;
 const pad=strokePadding(shape),box=`x="${shape.x-pad}" y="${shape.y-pad}" width="${shape.width+pad*2}" height="${shape.height+pad*2}"`;
 const strokeOnly={...shape,appearance:{...a,fill_enabled:false,stroke_enabled:true,stroke_color:'#ffffff',stroke_cap:'butt',stroke_gradient:null,stroke_texture:null,stroke_opacity:1}};
 const mask=`<mask id="tips-${shape.id}" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" ${box}><path d="${d}" ${paintAttributes(strokeOnly)}/>${tips.filter(t=>t.cut).map(t=>`<path d="${t.cut}" fill="black"/>`).join('')}${tips.map(t=>`<path d="${t.d}" fill="${t.closed?'white':'none'}" stroke="${t.closed?'none':'white'}" stroke-width="${shape.stroke_width??2}" stroke-linecap="${a.stroke_cap??'round'}" stroke-linejoin="round"/>`).join('')}</mask>`;
 const fill=`<path d="${d}" ${paintAttributes({...shape,appearance:{...a,fill_enabled:a.fill_enabled??!!shape.closed,stroke_enabled:false}})}/>`;
 return `${fill}<defs>${mask}</defs><rect ${box} mask="url(#tips-${shape.id})" fill="${a.stroke_texture?`url(#stroke-texture-${shape.id})`:a.stroke_gradient?`url(#stroke-gradient-${shape.id})`:a.stroke_color??shape.fill}" opacity="${a.stroke_opacity??1}"/>`;
}
import {paintAttributes} from './appearance.js';

import {strokeTips,strokePadding} from './stroke-tips.js';
