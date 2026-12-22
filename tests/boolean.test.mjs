import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeEngine,createHeadlessEditor} from '../mcp/projects.mjs';
import {vectorPath,anchors,reshape,anchorCount} from '../web/vectors.js';
import {deleteAnchor,insertAnchor,nearestSegment} from '../web/vector-edit.js';
import {paintsNothing,canCombine,booleanShortcut} from '../web/boolean.js';
import {paintChildren} from '../web/stacking.js';
import {svgDocument} from '../web/export.js';
import {compileCssScene} from '../web/css-renderer.js';
await initializeEngine();
const layout=()=>({lines:[],style:{}});
function ring(t){
 const e=createHeadlessEditor();t.after(()=>e.free());const doc=()=>JSON.parse(e.snapshot()),get=id=>doc().shapes.find(s=>s.id===id);
 const outer=e.add('ellipse',0,0),inner=e.add('ellipse',30,30);
 e.update(JSON.stringify({...get(outer),x:0,y:0,width:100,height:100,fill:'#112233'}));e.update(JSON.stringify({...get(inner),x:30,y:30,width:40,height:40,fill:'#445566'}));
 const id=e.combine_shapes(JSON.stringify([outer,inner]),'subtract');return {e,doc,get,id,outer,inner};
}
test('a Boolean layer exports one outline with a hole and hides its children',t=>{
 const {doc,get,id}=ring(t),shape=get(id),shapes=doc().shapes;
 assert.equal(vectorPath(shape).match(/M/g).length,2);assert.equal(vectorPath(shape).match(/Z/g).length,2);
 assert.equal(paintChildren(shapes).has(id),false);assert.equal(paintsNothing(shape),false);assert.equal(paintsNothing({kind:'group'}),true);
 const svg=svgDocument(shapes,{x:0,y:0,width:100,height:100},1,null,layout);
 assert.equal(svg.match(/<path /g).length,1);assert.doesNotMatch(svg,/<ellipse/);assert.match(svg,/#112233/);assert.doesNotMatch(svg,/#445566/);
 const css=compileCssScene(shapes,{textLayout:layout});assert.equal(css.html.match(/data-px-id/g).length,1);assert.match(css.html,/<path /);
});
test('flattened outlines stay editable, and removing the hole leaves a disc',t=>{
 const {e,get,id}=ring(t),flat=get(e.flatten_shapes(JSON.stringify([id])));
 assert.equal(flat.kind,'pen');assert.equal(anchorCount(flat),8);assert.deepEqual(anchors(flat).map(a=>a.contour),[0,0,0,0,1,1,1,1]);
 const same=reshape(flat,anchors(flat));for(const key of ['x','y','width','height'])assert.ok(Math.abs(same[key]-flat[key])<.01);assert.equal(same.subpaths.length,1);
 assert.throws(()=>e.split_path(flat.id,1),/more than one outline/);
 const hit=nearestSegment(flat,{x:50,y:30});assert.ok(hit.distance<.1&&hit.segment>=4);
 const more=insertAnchor(flat,hit.segment,Math.min(.9,Math.max(.1,hit.t)));assert.equal(more.points.length,4);assert.equal(more.subpaths[0].points.length,5);e.update(JSON.stringify(more));
 let shape=flat;while(shape.subpaths.length)shape=deleteAnchor(shape,shape.points.length);
 assert.equal(shape.points.length,4);e.update(JSON.stringify(shape));assert.equal(get(flat.id).subpaths,undefined);
});
test('text and frames are refused without changing the document',t=>{
 const {e,id}=ring(t),text=e.add('text',0,0),before=e.snapshot();
 assert.throws(()=>e.combine_shapes(JSON.stringify([id,text]),'union'),/Text/);assert.throws(()=>e.flatten_shapes(JSON.stringify([text])),/Text/);assert.throws(()=>e.reparent_many(JSON.stringify([text]),id),/Text/);assert.equal(e.snapshot(),before);
 assert.equal(canCombine([{kind:'text'}]),false);assert.equal(canCombine([]),false);
});
test('shortcuts follow the physical key',()=>{
 const press=(code,more={})=>booleanShortcut({code,altKey:true,shiftKey:true,...more});
 assert.deepEqual(['KeyU','KeyS','KeyI','KeyE','KeyF'].map(c=>press(c)),['union','subtract','intersect','exclude','flatten']);assert.equal(press('KeyA'),null);assert.equal(press('KeyS',{metaKey:true}),null);
});
