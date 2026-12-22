import {visualBounds} from './rotation.js';
export const maskTypes=[['alpha','Alpha (use transparency)'],['vector','Vector (use shape outlines)'],['luminance','Luminance (use brightness)']];
/** Splits siblings, in paint order, into runs under the same mask. Hidden masks do nothing. */
export function maskRuns(siblings=[]){
 const runs=[{mask:null,layers:[]}];
 for(const s of siblings){if(!s.mask)runs.at(-1).layers.push(s);else if(!s.hidden)runs.push({mask:s,layers:[]});}
 return runs.filter(run=>run.mask||run.layers.length);
}
/** A layer as a Vector mask sees it: its solid outline, without paint, stroke or effects. */
export function silhouette(s){
 const a=s.appearance;
 return {...s,kind:s.kind==='image'?'rectangle':s.kind,image:null,fill:'#ffffff',border_widths:null,mask:'',appearance:{opacity:1,corner_radius:a?.corner_radius??0,corner_radii:a?.corner_radii??null,fill_enabled:s.kind!=='frame'||(a?.fill_enabled??true),stroke_enabled:false,stroke_color:'#000000'}};
}
/** The mask over a layer among all shapes of a scene, if any. */
export function maskOver(s,shapes){
 if(!s.parent_id||s.mask||shapes.find(p=>p.id===s.parent_id)?.boolean)return null;
 let mask=null;for(const other of shapes){if(other.id===s.id)return mask;if(other.parent_id===s.parent_id&&other.mask&&!other.hidden)mask=other;}
 return mask;
}
export const maskBox=(mask,output)=>mask.mask==='vector'?visualBounds(mask):output;
/** Turns brightness into transparency, using the weights SVG and CSS masks use. */
export function luminanceToAlpha(context,width,height){
 const pixels=context.getImageData(0,0,width,height),d=pixels.data;
 for(let i=0;i<d.length;i+=4)d[i+3]=Math.round(d[i+3]*(.2125*d[i]+.7154*d[i+1]+.0721*d[i+2])/255);
 context.putImageData(pixels,0,0);
}
