import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeEngine,createHeadlessEditor} from '../mcp/projects.mjs';
import {maskRuns,silhouette,luminanceToAlpha,maskOver} from '../web/masks.js';
import {svgDocument,exportBounds} from '../web/export.js';
import {compileCssScene} from '../web/css-renderer.js';
await initializeEngine();
const layout=()=>({lines:[],style:{}});
function scene(t,type='alpha'){
 const e=createHeadlessEditor();t.after(()=>e.free());const shapes=()=>JSON.parse(e.snapshot()).shapes,get=id=>shapes().find(s=>s.id===id),edit=(id,p)=>e.update(JSON.stringify({...get(id),...p}));
 const mask=e.add('ellipse',0,0),art=e.add('rectangle',0,0);edit(mask,{x:0,y:0,width:100,height:100,fill:'#ff0000'});edit(art,{x:50,y:0,width:100,height:100,fill:'#0000ff'});
 assert.equal(e.toggle_mask(JSON.stringify([mask,art])),mask);if(type!=='alpha')edit(mask,{mask:type});
 return {e,shapes,get,edit,mask,art,group:get(mask).parent_id};
}
test('runs split at each visible mask',()=>{
 const s=(id,p={})=>({id,...p}),runs=maskRuns([s(1),s(2,{mask:'alpha'}),s(3),s(4,{mask:'alpha',hidden:true}),s(5),s(6,{mask:'vector'}),s(7)]);
 assert.deepEqual(runs.map(r=>[r.mask?.id??0,r.layers.map(l=>l.id)]),[[0,[1]],[2,[3,5]],[6,[7]]]);
});
test('SVG export clips layers to the mask and exports only the visible area',t=>{
 const {shapes,mask}=scene(t),box=exportBounds(shapes());assert.deepEqual(box,{x:50,y:0,width:50,height:100});
 const svg=svgDocument(shapes(),box,1,null,layout);assert.match(svg,new RegExp(`<mask id="mask-${mask}"[^>]*mask-type:alpha`));assert.match(svg,new RegExp(`<g mask="url\\(#mask-${mask}\\)">`));assert.ok(svg.indexOf('#ff0000')<svg.indexOf('</mask>'));assert.ok(svg.indexOf('#0000ff')>svg.indexOf('</mask>'));
 assert.equal(maskOver(shapes().find(s=>s.fill==='#0000ff'),shapes()).id,mask);
});
test('vector masks ignore paint and opacity; luminance masks keep it',t=>{
 const v=scene(t,'vector');v.edit(v.mask,{appearance:{...v.get(v.mask).appearance,opacity:0,fill_enabled:false,corner_radius:0,stroke_enabled:false,stroke_color:'#000000'}});
 const box={x:0,y:0,width:100,height:100},svg=svgDocument(v.shapes(),box,1,null,layout);assert.match(svg,/<mask[^>]*alpha">.*#ffffff.*<\/mask>/);
 const l=scene(t,'luminance');assert.match(svgDocument(l.shapes(),box,1,null,layout),/mask-type:luminance">.*#ff0000.*<\/mask>/);
 assert.equal(silhouette({kind:'image',image:{}}).kind,'rectangle');
 const data=new Uint8ClampedArray([255,255,255,255,0,0,0,255,255,0,0,255]);luminanceToAlpha({getImageData:()=>({data}),putImageData(){}},3,1);assert.deepEqual([data[3],data[7],data[11]],[255,0,54]);
});
test('web export masks editable layers and keeps the mask from painting',t=>{
 const {shapes,mask,art}=scene(t),{html,css}=compileCssScene(shapes(),{textLayout:layout});
 assert.match(html,new RegExp(`class="px-mask"[^>]*url\\(#px-mask-${mask}\\)`));assert.match(html,new RegExp(`data-px-id="${art}"`));assert.match(css,new RegExp(`px-node-${mask}[^}]*visibility:hidden`));
});
