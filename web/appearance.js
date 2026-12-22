import {paintLayers} from './paints.js';
import {effectBlur} from './effect-values.js';
import {sceneToWorld} from './rotation.js';
import {paintsNothing} from './boolean.js';
import {maskRuns,silhouette,luminanceToAlpha} from './masks.js';
import {visibleShadows,compositeGeometry,effectSurfaceSize,drawShadow,shadowFilter,layerBlurFilter} from './shadows.js';
export function appearance(s) {
  return s.appearance??{opacity:1,corner_radius:0,fill_enabled:!s.points?.length||!!s.closed,stroke_enabled:!!s.points?.length,stroke_color:s.points?.length?s.fill:'#000000'};
}
export function radius(s){return Math.min(appearance(s).corner_radius,s.width/2,s.height/2);}
export function radii(s){const a=appearance(s),r=a.corner_radii??Array(4).fill(a.corner_radius);const scale=Math.min(1,s.width/(r[0]+r[1]),s.width/(r[3]+r[2]),s.height/(r[0]+r[3]),s.height/(r[1]+r[2]));return r.map(v=>v*scale);}
export function roundedContains(s,p){
 if(p.x<s.x||p.x>s.x+s.width||p.y<s.y||p.y>s.y+s.height)return false;
 const [tl,tr,br,bl]=radii(s),right=s.x+s.width,bottom=s.y+s.height;
 for(const [r,x,y,left,top] of [[tl,s.x+tl,s.y+tl,true,true],[tr,right-tr,s.y+tr,false,true],[br,right-br,bottom-br,false,false],[bl,s.x+bl,bottom-bl,true,false]])if((left?p.x<x:p.x>x)&&(top?p.y<y:p.y>y)&&Math.hypot(p.x-x,p.y-y)>r)return false;
 return true;
}
export function roundedSvg(s,attributes=''){
 const [tl,tr,br,bl]=radii(s),x=s.x,y=s.y,right=x+s.width,bottom=y+s.height;
 if(tl===tr&&tr===br&&br===bl)return `<rect x="${x}" y="${y}" width="${s.width}" height="${s.height}" rx="${tl}" ${attributes}/>`;
 const arc=(r,ex,ey)=>r?`A ${r} ${r} 0 0 1 ${ex} ${ey}`:`L ${ex} ${ey}`;
 return `<path d="M ${x+tl} ${y} H ${right-tr} ${arc(tr,right,y+tr)} V ${bottom-br} ${arc(br,right-br,bottom)} H ${x+bl} ${arc(bl,x,bottom-bl)} V ${y+tl} ${arc(tl,x+tl,y)} Z" ${attributes}/>`;
}
export function paintAttributes(s){const a=appearance(s);return `fill="${a.fill_enabled?(a.fill_texture?`url(#fill-texture-${s.id})`:a.gradient?`url(#gradient-${s.id})`:s.fill):'none'}" stroke="${a.stroke_enabled?(a.stroke_texture?`url(#stroke-texture-${s.id})`:a.stroke_gradient?`url(#stroke-gradient-${s.id})`:a.stroke_color):'none'}" fill-opacity="${a.fill_opacity??1}" stroke-opacity="${a.stroke_opacity??1}" stroke-width="${s.stroke_width??2}" stroke-linecap="${a.stroke_cap??'round'}" stroke-linejoin="${a.stroke_join??'round'}" stroke-miterlimit="${a.stroke_miter_limit??10}"${a.stroke_dash?.length?` stroke-dasharray="${a.stroke_dash.join(' ')}" stroke-dashoffset="${a.stroke_dash_offset??0}"`:''}`;}
// Composite each layer with its descendants before applying opacity. This avoids
// dark overlaps when a translucent frame contains overlapping children.
export function drawScene(shapes,context,paint) {
 shapes=sceneToWorld(shapes);
 const {children,geometry,masked}=compositeGeometry(shapes,appearance);
 const visit=(s,target,outline=false)=>{
  if(s.hidden)return;if(outline)s=silhouette(s);const a=appearance(s);if(a.opacity===0)return;
  const content=c=>{if(!paintsNothing(s))for(const layer of paintLayers(s)){c.save();const blend=layer.appearance?.paint_blend_mode??'normal';c.globalCompositeOperation=blend==='normal'?'source-over':blend==='plus-lighter'?'lighter':blend;paint(layer,c);c.restore();}c.save();if(s.kind==='frame'&&s.clip_content){if(s.rotation){c.translate(s.x,s.y);c.rotate(-s.rotation*Math.PI/180);}c.beginPath();c.roundRect(s.rotation?0:s.x,s.rotation?0:s.y,s.width,s.height,radii(s));c.clip();if(s.rotation){c.rotate(s.rotation*Math.PI/180);c.translate(-s.x,-s.y);}}for(const run of maskRuns(children.get(s.id)))drawRun(run,c,outline);c.restore();};
   const blend=a.blend_mode??'pass-through',shadows=visibleShadows(a),layerBlur=effectBlur(a,'layer_blur');if(blend==='pass-through'&&a.opacity===1&&!shadows.length&&!layerBlur){content(target);return;}
  const box=geometry.get(s.id)?.content;if(!box)return;const density=Math.hypot(target.getTransform().a,target.getTransform().b),size=effectSurfaceSize(box,density),surface=new OffscreenCanvas(size.width,size.height),layer=surface.getContext('2d');layer.setTransform(size.scale,0,0,size.scale,-box.x*size.scale,-box.y*size.scale);content(layer);
  const sourceBox={...box,width:size.width/size.scale,height:size.height/size.scale};
  for(const shadow of [...shadows].reverse().filter(s=>s.kind==='inner'))drawShadow(layer,surface,sourceBox,shadow);
  const compose=c=>{for(const shadow of [...shadows].reverse().filter(s=>s.kind!=='inner'))drawShadow(c,surface,sourceBox,shadow);c.drawImage(surface,sourceBox.x,sourceBox.y,sourceBox.width,sourceBox.height);};
   target.save();target.globalAlpha*=a.opacity;target.globalCompositeOperation=blend==='plus-lighter'?'lighter':['normal','pass-through'].includes(blend)?'source-over':blend;
  if(layerBlur||(shadows.length&&(a.opacity<1||blend!=='pass-through'))){const output=geometry.get(s.id).output,outSize=effectSurfaceSize(output,density),combined=new OffscreenCanvas(outSize.width,outSize.height),c=combined.getContext('2d');c.setTransform(outSize.scale,0,0,outSize.scale,-output.x*outSize.scale,-output.y*outSize.scale);compose(c);if(layerBlur)target.filter=`blur(${layerBlur*density/2}px)`;target.drawImage(combined,output.x,output.y,outSize.width/outSize.scale,outSize.height/outSize.scale);}else compose(target);
  target.restore();
 };
 // The masked layers and their mask are drawn apart, then the mask's
 // transparency or brightness decides how much of the layers is kept.
 const drawRun=({mask,layers},target,outline)=>{
  if(!mask){for(const child of layers)visit(child,target,outline);return;}
  const box=masked.get(mask.id);if(!box)return;
  const density=Math.hypot(target.getTransform().a,target.getTransform().b),size=effectSurfaceSize(box,density);
  const surface=()=>{const c=new OffscreenCanvas(size.width,size.height).getContext('2d');c.setTransform(size.scale,0,0,size.scale,-box.x*size.scale,-box.y*size.scale);return c;};
  const art=surface(),cover=surface();
  for(const child of layers)visit(child,art,outline);
  visit(mask,cover,outline||mask.mask==='vector');
  if(mask.mask==='luminance'&&!outline)luminanceToAlpha(cover,size.width,size.height);
  art.setTransform(1,0,0,1,0,0);art.globalAlpha=1;art.globalCompositeOperation='destination-in';art.drawImage(cover.canvas,0,0);
  target.drawImage(art.canvas,box.x,box.y,size.width/size.scale,size.height/size.scale);
 };
 for(const root of children.get(0)??[])visit(root,context);
}
export function sceneSvg(shapes,paint){
 shapes=sceneToWorld(shapes);
 const {geometry,children:childMap,masked}=compositeGeometry(shapes,appearance);
 const drawRun=({mask,layers},outline)=>{
  if(!mask)return layers.map(s=>visit(s,outline)).join('');
  const box=masked.get(mask.id);if(!box)return '';
  return `<mask id="mask-${mask.id}" maskUnits="userSpaceOnUse" x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" style="mask-type:${mask.mask==='luminance'&&!outline?'luminance':'alpha'}">${visit(mask,outline||mask.mask==='vector')}</mask><g mask="url(#mask-${mask.id})">${layers.map(s=>visit(s,outline)).join('')}</g>`;
 };
 const visit=(s,outline=false)=>{if(s.hidden)return '';if(outline)s=silhouette(s);const a=appearance(s);let children=maskRuns(childMap.get(s.id)).map(run=>drawRun(run,outline)).join('');if(s.kind==='frame'&&s.clip_content)children=`<g clip-path="url(#frame-clip-${s.id})">${children}</g>`;const filter=shadowFilter(`shadows-${s.id}`,geometry.get(s.id)?.content,a.shadows),blur=layerBlurFilter(`blur-${s.id}`,geometry.get(s.id)?.output,effectBlur(a,'layer_blur'));return `<g opacity="${a.opacity}"${a.blend_mode&&a.blend_mode!=='pass-through'?` style="isolation:isolate;mix-blend-mode:${a.blend_mode}"`:''}>${blur?`<defs>${blur}</defs><g filter="url(#blur-${s.id})">`:""}${filter?`<defs>${filter}</defs><g filter="url(#shadows-${s.id})">`:""}${paintsNothing(s)?'':paintLayers(s).map(layer=>{const blend=layer.appearance?.paint_blend_mode;return blend&&blend!=='normal'?`<g style="mix-blend-mode:${blend}">${paint(layer)}</g>`:paint(layer);}).join('')}${children}${filter?"</g>":""}${blur?"</g>":""}</g>`;};
 return shapes.filter(s=>!s.parent_id).map(s=>visit(s)).join('');
}

export function withPaintOpacity(ctx,style,kind,paint){const alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*(style[kind+'_opacity']??1);try{paint();}finally{ctx.globalAlpha=alpha;}}
