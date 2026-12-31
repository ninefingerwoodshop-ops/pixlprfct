import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {deflateSync,zipSync,unzipSync} from 'fflate';
import {parseSchema,compileSchema,encodeBinarySchema} from 'kiwi-schema';
import {parseFigma,decodeKiwi,inflateBounded} from '../web/figma/parse.js';
import {convertFigma,vectorCommands} from '../web/figma/convert.js';
import {readDesignFile} from '../web/design-import.js';
import init,{Editor} from '../web/pkg/pixlprfct_core.js';
const {readDesign}=createRequire(import.meta.url)('../desktop/design-files.cjs');
await init({module_or_path:await readFile(new URL('../web/pkg/pixlprfct_core_bg.wasm',import.meta.url))});
const fixture=async name=>parseFigma(await readFile(new URL(`fixtures/figma/${name}`,import.meta.url)));
function load(body){const e=new Editor();try{e.load(body);return JSON.parse(e.snapshot());}finally{e.free();}}
const node=(id,type,parent='page',extra={})=>({guid:id,type,name:id,parentIndex:{guid:parent,position:id},size:{x:100,y:50},...extra});
const parsed=(nodes,extra={})=>({message:{nodeChanges:[node('page','CANVAS',null),...nodes]},images:new Map(),...extra});
const solid=(r,g,b,a=1)=>({type:'SOLID',color:{r,g,b,a}});
test('real deflate export imports editable hierarchy, paints and stroke; edits undo and persist',async()=>{
 const p=await fixture('circle.fig');assert.equal(p.version,101);
 const {body,report}=await convertFigma(p,'circle.fig');assert.equal(report.pages,1);assert.equal(report.layers,2);assert.deepEqual(report.warnings,[]);
 const e=new Editor();try{e.load(body);const before=e.snapshot(),[frame,circle]=JSON.parse(before).shapes;
  assert.equal(frame.width,350);assert.equal(circle.width,300);assert.equal(circle.parent_id,frame.id);assert.equal(circle.fill,'#ff0000');assert.equal(circle.stroke_width,5);assert.ok(Math.abs(circle.x-25)<1e-6);
  e.update(JSON.stringify({...circle,width:280}));assert.equal(JSON.parse(e.snapshot()).shapes[1].width,280);e.undo();assert.equal(e.snapshot(),before);e.redo();const restored=load(e.snapshot());assert.equal(restored.shapes[1].width,280);assert.equal(restored.shapes[1].parent_id,frame.id);assert.equal(restored.shapes[1].fill,'#ff0000');
 }finally{e.free();}
});
test('real Zstandard export has editable curves and an explicit compound-path report',async()=>{
 const p=await fixture('vector-zstd.fig');assert.equal(p.version,106);const {body,report}=await convertFigma(p,'vector.fig'),doc=load(body);
 assert.ok(doc.shapes.some(s=>s.kind==='pen'&&s.handles?.length));assert.ok(report.warnings.some(w=>w.message.includes('Compound')));assert.equal(report.layers,27);
});
test('unfilled native vector networks import editable points without fill geometry',async()=>{
 const {body}=await convertFigma(await fixture('open-path.fig'),'line.fig');const pen=load(body).shapes.find(s=>s.kind==='pen');assert.ok(pen);assert.equal(pen.points.length,2);assert.equal(pen.closed,false);
});
test('pages use source order and omit Figma internal canvases',async()=>{
 const p=parsed([node('page2','CANVAS',null,{parentIndex:{position:'A'}}),node('internal','CANVAS',null,{name:'Internal Only Canvas'}),node('b','RECTANGLE'),node('a','RECTANGLE'),node('c','TEXT','page2',{textData:{characters:'Hello'},fontName:{family:'Inter',style:'Bold'},fontSize:24,textAlignVertical:'CENTER'})]);
 const {body}=await convertFigma(p);const d=load(body);assert.equal(d.pages.length,2);assert.equal(d.pages[0].name,'page2');assert.deepEqual(d.shapes.map(s=>s.name),['c','a','b']);assert.equal(d.shapes[0].text,'Hello');assert.equal(d.shapes[0].typography.font_weight,700);assert.equal(d.shapes[0].typography.vertical_align,'center');
});
test('rotation converts Figma origin-based transforms to editor center-based geometry',async()=>{
 const {body}=await convertFigma(parsed([node('rotated','RECTANGLE','page',{transform:{m00:0,m01:-1,m10:1,m11:0,m02:100,m12:200}})]));const s=load(body).shapes[0];
 assert.equal(s.rotation,-90);assert.equal(s.x,25);assert.equal(s.y,225);assert.equal(s.width,100);assert.equal(s.height,50);
});
test('multiple paints, gradients, effects, auto layout and text remain native controls',async()=>{
 const {body}=await convertFigma(parsed([node('frame','FRAME','page',{stackMode:'HORIZONTAL',stackSpacing:8,stackPadding:12,stackCounterAlignItems:'CENTER',stackPrimaryAlignItems:'SPACE_BETWEEN',fillPaints:[solid(1,0,0,.5),{type:'GRADIENT_LINEAR',stops:[{position:0,color:{r:1,g:1,b:1,a:1}},{position:1,color:{r:0,g:0,b:0,a:0}}]}],strokePaints:[solid(0,0,0)],effects:[{type:'DROP_SHADOW',offset:{x:2,y:4},radius:8,color:{r:0,g:0,b:0,a:.2}}]}),node('text','TEXT','frame',{textData:{characters:'Editable'},fontName:{family:'Inter',style:'Regular'},textAlignHorizontal:'CENTER'})]));
 const [frame,text]=load(body).shapes;assert.equal(frame.auto_layout.direction,'horizontal');assert.equal(frame.auto_layout.gap,8);assert.equal(frame.appearance.fills.length,2);assert.equal(frame.appearance.fills[0].opacity,.5);assert.equal(frame.appearance.fills[1].gradient.kind,'linear');assert.equal(frame.appearance.shadows[0].blur,8);assert.equal(text.parent_id,frame.id);assert.equal(text.typography.align,'center');
});
test('component sources become masters and instances expand with overrides into editable layers',async()=>{
 const {body,report}=await convertFigma(parsed([node('master','SYMBOL'),node('label','TEXT','master',{textData:{characters:'Source'}}),node('instance','INSTANCE','page',{symbolData:{symbolID:'master',symbolOverrides:[{guidPath:{guids:['label']},textData:{characters:'Override'}}]}})]));
 const d=load(body),master=d.shapes.find(s=>s.name==='master'),instance=d.shapes.find(s=>s.name==='instance');assert.equal(master.component.type,'master');assert.equal(instance.component,null);assert.equal(d.shapes.find(s=>s.parent_id===instance.id).text,'Override');assert.equal(report.instances,1);assert.equal(report.components,1);assert.ok(report.warnings.some(w=>w.message.includes('detached')));
});
test('embedded images are cached, converted to native image paints and missing images are reported',async()=>{
 const hash='a'.repeat(40),bytes=Uint8Array.from([137,80,78,71]),image={type:'IMAGE',imageRef:hash,imageScaleMode:'FIT'};let calls=0;
 const {body,report}=await convertFigma(parsed([node('one','RECTANGLE','page',{fillPaints:[image]}),node('two','RECTANGLE','page',{fillPaints:[image]}),node('missing','RECTANGLE','page',{fillPaints:[{...image,imageRef:'b'.repeat(40)}]})],{images:new Map([[hash,bytes]])}),'images.fig',{prepareImage:async()=>{calls++;return {data_url:'data:image/png;base64,iVBORw0KGgo=',width:1,height:1};}});
 assert.equal(calls,1);assert.equal(report.images,1);assert.equal(load(body).shapes.find(s=>s.name==='one').appearance.fills[0].media.mode,'fit');assert.ok(report.warnings.some(w=>w.message.includes('Missing embedded')));
});
test('mixed text, masks, variables, prototypes and unsupported paints appear in the review report',async()=>{
 const {body,report}=await convertFigma(parsed([node('text','TEXT','page',{textData:{characters:'Read me',styleOverrideTable:[{}]},fontName:{family:'Inter',style:'Italic'},isMask:true,reactions:[{}],boundVariables:{x:1},fillPaints:[{type:'VIDEO'}]})]));load(body);assert.ok(report.warnings.length>=5);
});
test('masks keep clipping with their type inside a group or frame',async()=>{
 const kids=type=>[node('f'+type,'FRAME'),node('m'+type,'ELLIPSE','f'+type,{mask:true,...(type&&{maskType:type})}),node('r'+type,'RECTANGLE','f'+type)];
 const {body,report}=await convertFigma(parsed([...kids(''),...kids('OUTLINE'),...kids('LUMINANCE'),node('old','FRAME'),node('mold','ELLIPSE','old',{mask:true,maskIsOutline:true})])),shapes=load(body).shapes,mask=name=>shapes.find(s=>s.name===name).mask;
 assert.deepEqual(['m','mOUTLINE','mLUMINANCE','mold'].map(mask),['alpha','vector','luminance','vector']);assert.equal(mask('r'),undefined);assert.ok(!report.warnings.some(w=>/mask/i.test(JSON.stringify(w))));
 const page=await convertFigma(parsed([node('top','ELLIPSE','page',{mask:true})]));assert.equal(load(page.body).shapes[0].mask,undefined);assert.ok(page.report.warnings.some(w=>/directly on a page/.test(JSON.stringify(w))));
});
test('cycles, duplicate IDs, missing pages and overlarge text fail before creating a project',async()=>{
 for(const p of [parsed([node('a','FRAME','b'),node('b','FRAME','a')]),parsed([node('a','RECTANGLE'),node('a','RECTANGLE')]),{message:{nodeChanges:[]}},parsed([node('text','TEXT','page',{textData:{characters:'x'.repeat(10001)}})])])await assert.rejects(()=>convertFigma(p));
});
test('self-contained binary schema is interpreted as data, including hostile property names',()=>{
 const schema=parseSchema('message Node { string name = 1; } message Message { Node[] nodeChanges = 1; string __proto__ = 2; }'),codec=compileSchema(schema);
 const data=codec.encodeMessage({nodeChanges:[{name:'test'}],__proto__:null});const decoded=decodeKiwi(schema,data);assert.equal(Object.getPrototypeOf(decoded),null);assert.equal(decoded.nodeChanges[0].name,'test');
 const chunks=[encodeBinarySchema(schema),data].map(x=>deflateSync(x));const raw=new Uint8Array(12+chunks.reduce((n,c)=>n+4+c.length,0)),v=new DataView(raw.buffer);raw.set(new TextEncoder().encode('fig-kiwi'));v.setUint32(8,101,true);let at=12;for(const c of chunks){v.setUint32(at,c.length,true);raw.set(c,at+4);at+=4+c.length;}
 assert.equal(parseFigma(raw).message.nodeChanges[0].name,'test');assert.equal(parseFigma(zipSync({'canvas.fig':raw})).version,101);
});
test('invalid archives, unsafe paths, truncated chunks and excessive decompression are rejected',async()=>{
 assert.throws(()=>parseFigma(new Uint8Array([1,2,3])),/supported/);assert.throws(()=>parseFigma(zipSync({'../canvas.fig':new Uint8Array(5)})),/Invalid path/);
 const zipped=unzipSync(await readFile(new URL('fixtures/figma/circle.fig',import.meta.url))),canvas=zipped['canvas.fig'];assert.throws(()=>parseFigma(canvas.subarray(0,24)),/truncated/);
 assert.throws(()=>inflateBounded(deflateSync(new Uint8Array(100_000)),100),/limit/);
 // A Zstandard single-segment frame declaring 4 GB must be refused before allocation.
 assert.throws(()=>inflateBounded(new Uint8Array([0x28,0xb5,0x2f,0xfd,0xa0,255,255,255,255]),1024),/limit/);
 assert.throws(()=>vectorCommands(new Uint8Array([4])),/Invalid/);
});
test('native desktop reads binary Figma files and keeps PixlPrfct JSON import compatible',async()=>{
 const file=new URL('fixtures/figma/circle.fig',import.meta.url);const native=await readDesign(fileURLToPath(file));assert.equal(native.name,'circle.fig');assert.equal(parseFigma(native.data).version,101);
 const dir=await mkdtemp(path.join(os.tmpdir(),'pixl-import-'));try{
  await writeFile(path.join(dir,'design.pixl'),'{}');const design=await readDesign(path.join(dir,'design.pixl'));assert.equal((await readDesignFile(design)).body,'{}');
  await writeFile(path.join(dir,'large.pixl'),new Uint8Array(5_000_001));await assert.rejects(()=>readDesign(path.join(dir,'large.pixl')),/smaller/);await assert.rejects(()=>readDesign(path.join(dir,'code.js')),/Choose/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('Figma library variables, aliases, shared styles and variant sets remain reusable after merge',async()=>{
 const {librarySnapshot,mergeLibrary}=await import('../web/library-model.js');
 const variable=(id,values)=>node(id,'VARIABLE','internal',{key:id,variableSetID:{guid:'tokens'},variableResolvedType:'COLOR',variableDataValues:{entries:values.map((value,i)=>({modeID:'mode'+i,variableData:{value}}))}});
 const alias={value:{alias:{assetRef:{key:'brand'}}}},p=parsed([
  node('internal','CANVAS',null,{isInternalOnly:true}),node('tokens','VARIABLE_SET','internal',{key:'token-key',variableSetModes:[{id:'mode0',name:'Light'},{id:'mode1',name:'Dark'}]}),
  variable('brand',[{colorValue:{r:1,g:0,b:0,a:1}},{colorValue:{r:0,g:0,b:1,a:1}}]),variable('semantic',[{alias:{assetRef:{key:'brand'}}},{alias:{assetRef:{key:'brand'}}}]),
  node('paint-style','ROUNDED_RECTANGLE','internal',{styleType:'FILL',key:'paint-style-key',fillPaints:[{...solid(1,0,0),colorVar:alias}]}),
  node('type-style','TEXT','internal',{styleType:'TEXT',key:'type-style-key',fontName:{family:'Arial',style:'Bold'},fontSize:24}),
  node('set','FRAME','page',{name:'Button',isStateGroup:true,componentPropDefs:[{id:'state',name:'State',type:'VARIANT'}]}),
  ...['Default','Hover'].flatMap((value,i)=>[node('main'+i,'SYMBOL','set',{name:'State='+value,variantPropSpecs:[{propDefId:'state',value}],fillPaints:[solid(1,0,0)],styleIdForFill:{assetRef:{key:'paint-style-key'}}}),node('label'+i,'TEXT','main'+i,{textData:{characters:value},styleIdForText:{assetRef:{key:'type-style-key'}}})]),
 ]);
 const {body,report}=await convertFigma(p,'System.fig'),d=load(body);assert.equal(report.variables,2);assert.equal(report.styles,2);assert.equal(report.variantSets,1);assert.equal(d.component_sets[0].name,'Button');assert.deepEqual(d.component_sets[0].variants.map(v=>v.values),[['Default'],['Hover']]);assert.deepEqual(d.variables.values[1].values,{1:{alias:1},2:{alias:1}});assert.equal(d.shapes.find(s=>s.name==='label0').text_style,1);
 const e=new Editor();try{e.add('rectangle',0,0);e.load(JSON.stringify(mergeLibrary(JSON.parse(e.snapshot()),{id:'figma-library',workspace:'local',name:'System',revision:1,body:librarySnapshot(d)})));const doc=JSON.parse(e.snapshot()),master=doc.component_sets[0].variants[0].component_id,instance=e.create_instance(master,500,500);assert.equal(JSON.parse(e.snapshot()).shapes.find(s=>s.id===instance).component.master,master);assert.equal(doc.color_styles[0].color_variables[1],doc.variables.values[0].id);}finally{e.free();}
});
test('cyclic and unavailable Figma variable aliases produce explicit warnings without broken bindings',async()=>{
 const p=parsed([node('tokens','VARIABLE_SET','page',{variableSetModes:[{id:'light',name:'Light'}]}),...['a','b'].map((id,i)=>node(id,'VARIABLE','page',{variableSetID:{guid:'tokens'},variableResolvedType:'COLOR',variableDataValues:{entries:[{modeID:'light',variableData:{value:{alias:{guid:i?'a':'b'}}}}]}})),node('main','SYMBOL','page',{fillPaints:[{...solid(1,0,0),colorVar:{value:{alias:{guid:'a'}}}}]})]);
 const {body,report}=await convertFigma(p);assert.equal(load(body).variables.values.length,0);assert(report.warnings.some(w=>w.message.includes('cyclic alias')));assert(report.warnings.some(w=>w.message.includes('unavailable paint variable')));
});
const slotDef=(id,name,extra={})=>({id,name,type:'SLOT',...extra}),slotRef=id=>({isSlot:true,componentPropRefs:[{defID:id,componentPropNodeField:'SLOT_CONTENT_ID'}]});
test('native slot definitions import as working slot properties with their settings',async()=>{
 const p=parsed([
  node('icon','SYMBOL','page',{key:'icon-key'}),
  node('card','SYMBOL','page',{componentPropDefs:[slotDef('body-def','Body#12:3',{description:'Put **content** here',preferredValues:{instanceSwapValues:[{type:'COMPONENT',key:'icon-key'}]},slotPropConfig:{minChildren:1,maxChildren:4,allowPreferredValuesOnly:true,displayByDefault:true,stretchChildOnInsert:true}}),{id:'label-def',name:'Label#1:2',type:'TEXT'}]}),
  // An auto-sized unfilled frame would otherwise import as a group.
  node('body','FRAME','card',{resizeToFit:true,...slotRef('body-def')}),node('text','TEXT','body',{textData:{characters:'Default'},isSlotContent:true}),
 ]);
 const {body,report}=await convertFigma(p,'Card.fig'),d=load(body),[property]=d.component_properties,frame=d.shapes.find(s=>s.name==='body');
 assert.equal(report.slotProperties,1);assert.equal(d.component_properties.length,1);
 assert.equal(property.name,'Body');assert.equal(property.kind,'slot');assert.equal(property.component_id,d.shapes.find(s=>s.name==='card').id);assert.deepEqual(property.targets,[frame.id]);
 assert.deepEqual(property.slot_settings,{description:'Put **content** here',min_children:1,max_children:4,preferred_instances:[d.shapes.find(s=>s.name==='icon').id],only_preferred_instances:true,display_empty:true,fill_counter_axis:true});
 assert.equal(frame.kind,'frame');assert.equal(frame.slot.property,property.id);
 // Only the property kinds that are still not imported are reported.
 assert.ok(report.warnings.some(w=>w.message.includes('text, boolean and instance-swap')));
 const e=new Editor();try{e.load(body);const card=property.component_id,instance=e.create_instance(card,600,0),snapshot=JSON.parse(e.snapshot()),copy=snapshot.shapes.find(s=>s.parent_id===instance&&s.slot);assert.ok(copy);assert.equal(snapshot.shapes.find(s=>s.parent_id===copy.id).text,'Default');e.clear_slot(copy.id);assert.equal(JSON.parse(e.snapshot()).shapes.filter(s=>s.parent_id===copy.id).length,0);}finally{e.free();}
});
test('a set-level slot definition becomes one slot property in each variant that uses it',async()=>{
 const p=parsed([
  node('set','FRAME','page',{name:'Card',isStateGroup:true,componentPropDefs:[{id:'state',name:'State',type:'VARIANT'},slotDef('body-def','Body#9:9'),slotDef('unused-def','Unused#9:8')]}),
  ...['Default','Wide','Empty'].flatMap((value,i)=>[node('main'+i,'SYMBOL','set',{name:'State='+value,variantPropSpecs:[{propDefId:'state',value}]}),...(i<2?[node('body'+i,'FRAME','main'+i,slotRef('body-def'))]:[node('plain'+i,'FRAME','main'+i)])]),
 ]);
 const {body,report}=await convertFigma(p,'Card.fig'),d=load(body),id=name=>d.shapes.find(s=>s.name===name).id;
 assert.equal(d.component_sets.length,1);assert.deepEqual(d.component_properties.map(q=>[q.name,q.component_id,q.targets]),[['Body',id('State=Default'),[id('body0')]],['Body',id('State=Wide'),[id('body1')]]]);
 assert.ok(report.warnings.some(w=>w.message.includes('no layer uses')));assert.equal(d.shapes.find(s=>s.name==='plain2').slot,undefined);
});
test('unsupported slot shapes degrade to ordinary layers with a warning instead of failing the import',async()=>{
 const p=parsed([
  node('card','SYMBOL','page',{componentPropDefs:[slotDef('outer-def','Outer'),slotDef('inner-def','Inner'),slotDef('text-def','Text slot',{description:'x'.repeat(10_001),slotPropConfig:{minChildren:5,maxChildren:2,allowPreferredValuesOnly:true},preferredValues:{instanceSwapValues:[{type:'COMPONENT',key:'elsewhere'}]}}),slotDef('gone-def','Gone',{isDeleted:true})]}),
  node('outer','FRAME','card',slotRef('outer-def')),node('inner','FRAME','outer',slotRef('inner-def')),node('label','TEXT','card',{textData:{characters:'x'},...slotRef('text-def')}),
  node('holder','FRAME','card',slotRef('text-def')),node('ghost','FRAME','card',slotRef('gone-def')),
  node('use','INSTANCE','page',{symbolData:{symbolID:'card'}}),
 ]);
 const {body,report}=await convertFigma(p,'Card.fig'),d=load(body),messages=report.warnings.map(w=>w.message).join('\n');
 assert.deepEqual(d.component_properties.map(q=>q.name),['Outer','Text slot']);
 const text=d.component_properties[1];assert.deepEqual(text.targets,[d.shapes.find(s=>s.name==='holder').id]);
 assert.deepEqual(text.slot_settings,{description:'',min_children:5,max_children:null,preferred_instances:[],only_preferred_instances:false,display_empty:false,fill_counter_axis:false});
 for(const part of ['nested inside another slot','not a plain frame','longer than 10 KB','not main components in this file','no layer uses'])assert.ok(messages.includes(part),part);
 assert.equal(d.shapes.find(s=>s.name==='ghost').slot,undefined);
 // The detached instance copy carries no slot binding.
 assert.ok(d.shapes.filter(s=>s.slot).every(s=>d.component_properties.some(q=>q.targets.includes(s.id))));
});

test('mixed fonts, sizes, colors, italics and decoration import as ranges; other mixed styles are reported',async()=>{
 const font=style=>({family:'Inter',style}),data={characters:'one two six',characterStyleIDs:[0,0,0,0,7,7,7],styleOverrideTable:[{styleID:7,fontName:font('Bold Italic'),textDecoration:'UNDERLINE'}]};
 const text=async more=>{const {body,report}=await convertFigma(parsed([node('text','TEXT','page',{textData:data,fontName:font('Regular'),fontSize:20,...more})]));return {shape:JSON.parse(typeof body==='string'?body:JSON.stringify(body)).shapes.find(s=>s.kind==='text'),report};};
 const {shape,report}=await text({});assert.deepEqual(shape.text_ranges,[{start:4,end:7,font_weight:700,italic:true,decoration:'underline'}]);assert.ok(!report.warnings.some(w=>/mixed text/i.test(JSON.stringify(w))));
 const sized=await text({textData:{...data,styleOverrideTable:[{styleID:7,fontSize:40,fontName:{family:'Lora',style:'Regular'},fillPaints:[{type:'SOLID',color:{r:1,g:0,b:0,a:1}}]}]}});assert.deepEqual(sized.shape.text_ranges,[{start:4,end:7,font_size:40,font_family:'Lora',fill:'#ff0000'}]);assert.ok(!sized.report.warnings.some(w=>/mixed text/i.test(JSON.stringify(w))));
 const spaced=await text({textData:{...data,styleOverrideTable:[{styleID:7,letterSpacing:{value:4,units:'PIXELS'}}]}});assert.equal(spaced.shape.text_ranges,undefined);assert.ok(spaced.report.warnings.some(w=>/mixed text/i.test(JSON.stringify(w))));
 assert.equal((await text({textDecoration:'STRIKETHROUGH',fontName:font('Italic')})).shape.typography.decoration,'strikethrough');
});
