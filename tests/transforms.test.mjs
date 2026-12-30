import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import init,{Editor} from '../web/pkg/pixlprfct_core.js';
import {svgDocument,exportBounds} from '../web/export.js';
import {compileCssScene} from '../web/css-renderer.js';
import {flipMatrix} from '../web/flip.js';
import {pdfTextRuns} from '../web/pdf-text.js';
import {dragScene} from '../web/drag-copy.js';
import {transformShortcut,outlineShortcut,canOutline,runTransform} from '../web/transform-actions.js';
await init({module_or_path:await readFile(new URL('../web/pkg/pixlprfct_core_bg.wasm',import.meta.url))});
const session=t=>{const e=new Editor();t.after(()=>e.free());const get=id=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id),edit=(id,p)=>{e.update(JSON.stringify({...get(id),...p}));return get(id);};return {e,get,edit};};
const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const text=()=>({lines:[{text:'Hi',x:10,y:20}],baseline:10,style:{font_family:'Inter',font_size:16,font_weight:400,align:'left'}});

test('corners, gradients and points mirror, and flipping back restores the layer',t=>{
 const {e,get,edit}=session(t),id=e.add('rectangle',10,20);
 const before=edit(id,{width:200,height:100,appearance:{...get(id).appearance,opacity:1,corner_radius:0,corner_radii:[10,20,30,40],fill_enabled:true,stroke_enabled:false,stroke_color:'#000000',gradient:{kind:'angular',start:[.5,.5],end:[1,.5],stops:[{position:0,color:'#ff0000',opacity:1},{position:.25,color:'#0000ff',opacity:1}]}}});
 e.flip_many(`[${id}]`,'horizontal');const flipped=get(id);
 assert.deepEqual(flipped.appearance.corner_radii,[20,10,40,30]);assert.deepEqual(flipped.appearance.gradient.end,[0,.5]);assert.deepEqual(flipped.appearance.gradient.stops.map(s=>s.position),[.75,1]);assert.equal(flipped.flip,undefined);
 e.flip_many(`[${id}]`,'horizontal');assert.deepEqual(get(id),before);
});
test('SVG and CSS output mirror text, images and picture paints once',t=>{
 const {e,get,edit}=session(t);
 const word=e.add('text',0,0),photo=e.add('rectangle',300,0),fill=e.add('rectangle',600,0);edit(word,{text:'Hi',width:100,height:40});
 edit(photo,{width:80,height:40});edit(fill,{width:80,height:40});
 const image=e.insert(JSON.stringify({...get(photo),id:0,kind:'image',x:300,image:{data_url:pixel,width:1,height:1,mode:'fill',zoom:1,offset_x:.5,offset_y:.5}}));
 const media={kind:'image',data_url:pixel,poster:'',width:1,height:1,mode:'fill',scale:1,offset_x:.5,offset_y:.5,rotation:0,filters:[0,0,0,0,0,0,0]};
 edit(fill,{appearance:{opacity:1,corner_radius:0,fill_enabled:true,stroke_enabled:false,stroke_color:'#000000',fills:[{id:1,color:'#ffffff',opacity:1,visible:true,gradient:null,media,blend_mode:'normal'}]}});
 for(const id of [word,image,fill]){
  e.flip_many(`[${id}]`,'horizontal');const s=get(id);assert.equal(s.flip,'horizontal');assert.deepEqual(flipMatrix(s),[-1,0,0,1,2*s.x+s.width,0]);
  const matrix=`matrix(${flipMatrix(s).join(' ')})`,svg=svgDocument([s],exportBounds([s]),1,null,text);
  assert.equal(svg.split(matrix).length-1,1,s.kind);
  assert.equal(compileCssScene([s],{textLayout:text}).html.split(matrix).length-1,1,s.kind);
 }
 const copy=new Editor();t.after(()=>copy.free());copy.load(e.snapshot());assert.equal(JSON.parse(copy.snapshot()).shapes.find(s=>s.id===word).flip,'horizontal');
 assert.throws(()=>edit(word,{flip:'diagonal'}),/flip/);
});
test('PDF text runs stay readable over mirrored text',()=>{
 const shape={id:1,kind:'text',text:'Hello',x:0,y:0,width:100,height:20,parent_id:0,typography:{font_family:'Inter',font_size:10,font_weight:400,align:'left',line_height:1,wrap:false,sizing:'fixed'}},runs=s=>pdfTextRuns([s],{x:0,y:0,width:100,height:20},(_,v)=>v.length*5,()=>8);
 const [plain]=runs(shape),[mirrored]=runs({...shape,flip:'horizontal'});
 assert.equal(mirrored.text,plain.text);assert.equal(mirrored.x,100-plain.x-plain.width);assert.equal(mirrored.y,plain.y);assert.equal(Math.abs(mirrored.angle),0);
});
test('refusals explain themselves and change nothing',t=>{
 const {e,get,edit}=session(t),frame=e.add('frame',0,0),child=e.add('rectangle',10,10);
 e.reparent_many(`[${child}]`,frame);e.create_component(frame);const instance=e.create_instance(frame,500,0),before=e.snapshot();
 assert.throws(()=>e.flip_many(`[${instance}]`,'horizontal'),/Detach/);assert.throws(()=>e.outline_strokes(`[${frame}]`),/stroke/);assert.equal(e.snapshot(),before);
 edit(child,{locked:true});assert.throws(()=>e.rotate_many(`[${child}]`,90),/Unlock/);assert.equal(get(child).rotation,0);
});
test('shortcuts, menu checks and turns',t=>{
 const key=(code,more={})=>({code,shiftKey:false,altKey:false,metaKey:false,ctrlKey:false,...more});
 assert.equal(transformShortcut(key('KeyH',{shiftKey:true})),'flip-horizontal');assert.equal(transformShortcut(key('KeyV',{shiftKey:true})),'flip-vertical');
 assert.equal(transformShortcut(key('KeyH')),null);assert.equal(transformShortcut(key('KeyH',{shiftKey:true,metaKey:true})),null);
 assert.equal(outlineShortcut(key('KeyO',{altKey:true,metaKey:true})),true);assert.equal(outlineShortcut(key('KeyO',{metaKey:true})),false);
 const line={id:2,kind:'line',parent_id:1,points:[[0,0],[1,1]]},group={id:1,kind:'group',parent_id:0};
 assert.equal(canOutline([group],[group,line]),true);assert.equal(canOutline([{id:3,kind:'text',appearance:{stroke_enabled:true}}],[]),false);
 const {e,get}=session(t),id=e.add('rectangle',0,0);runTransform(e,`[${id}]`,'rotate-right');assert.equal(get(id).rotation,-90);runTransform(e,`[${id}]`,'rotate-left');assert.equal(get(id).rotation,0);
});
test('an Alt-drag preview shows the originals as well as the copy',()=>{
 const page=[{id:1,parent_id:0,x:0},{id:2,parent_id:1,x:5},{id:3,parent_id:0,x:9}],moving=[{...page[0],x:100},{...page[1],x:105}];
 const scene=dragScene(page,[...moving,page[2]],moving);
 assert.deepEqual(scene.map(s=>s.x),[0,100,5,105,9]);assert.equal(new Set(scene.map(s=>s.id)).size,5);assert.equal(scene[2].parent_id,scene[0].id);assert.equal(scene[3].parent_id,1);
});
