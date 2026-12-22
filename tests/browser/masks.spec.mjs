import {test,expect,seed,saved,open} from './fixtures.mjs';
import {initializeEngine,createHeadlessEditor} from '../../mcp/projects.mjs';
await initializeEngine();
function shapes(){const e=createHeadlessEditor(),get=id=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id),edit=(id,p)=>e.update(JSON.stringify({...get(id),...p}));try{
 const circle=e.add('ellipse',0,0),square=e.add('rectangle',0,0);edit(circle,{name:'Circle',x:100,y:100,width:200,height:200,fill:'#ffffff'});edit(square,{name:'Square',x:200,y:100,width:200,height:200,fill:'#0000ff'});
 return {body:JSON.stringify({...JSON.parse(e.snapshot()),name:'Browser acceptance'}),circle,square};}finally{e.free();}}
// Samples the editor by screenshot: document point -> on-screen colour.
async function colors(page,points){
 const png=(await page.screenshot()).toString('base64');
 return page.evaluate(async({png,points})=>{const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();const c=new OffscreenCanvas(image.width,image.height).getContext('2d');c.drawImage(image,0,0);return points.map(([x,y])=>[...c.getImageData(x,y,1,1).data].slice(0,3));},{png,points});
}
const blue=c=>c[2]>200&&c[0]<60&&c[1]<60;
test('mask, change type, reopen and remove, in both canvas renderers',async({page},info)=>{
 const data=await seed(page,shapes());
 // Find the on-screen square before masking, to convert document points.
 const find=async()=>{const png=(await page.screenshot()).toString('base64');return page.evaluate(async png=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);const d=c.getImageData(0,0,i.width,i.height).data;let l=1e9,r=0,t=1e9,b=0;for(let y=0;y<i.height;y++)for(let x=300;x<1195;x++){const k=(y*i.width+x)*4;if(d[k+2]>240&&d[k]<20&&d[k+1]<20){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}return {l,r,t,b};},png);};
 const box=await find(),scale=(box.r-box.l+1)/200,at=(x,y)=>[Math.round(box.l+(x-200)*scale),Math.round(box.t+(y-100)*scale)];
 const inside=at(230,200),corner=at(290,110),outside=at(360,200);
 expect((await colors(page,[inside,corner,outside])).map(blue)).toEqual([true,true,true]);
 await page.locator(`[data-layer-id="${data.circle}"]`).click();await page.locator(`[data-layer-id="${data.square}"]`).click({modifiers:['ControlOrMeta']});
 await page.getByRole('button',{name:'Use as mask',exact:true}).click();
 const mask=async()=>(await saved(page)).shapes.find(s=>s.mask);await expect.poll(async()=>(await mask())?.name).toBe('Circle');
 expect((await saved(page)).shapes.find(s=>s.name==='Mask group')).toMatchObject({x:100,y:100,width:200,height:200});
 await page.screenshot({path:info.outputPath('masked.png')});
 expect((await colors(page,[inside,corner,outside])).map(blue)).toEqual([true,false,false]);
 await page.getByRole('button',{name:'CSS canvas',exact:true}).click();await page.waitForTimeout(300);await page.screenshot({path:info.outputPath('css.png')});
 expect((await colors(page,[inside,corner,outside])).map(blue)).toEqual([true,false,false]);
 await page.locator('button',{hasText:/^(CSS|Vector|Canvas).*canvas$|^Design canvas$/}).first().click();
 await page.evaluate(()=>{const s=document.querySelector('#mask-section select');s.value='luminance';s.dispatchEvent(new Event('change',{bubbles:true}));});await expect.poll(async()=>(await mask()).mask).toBe('luminance');
 await open(page);expect((await mask()).mask).toBe('luminance');
 await page.locator(`[data-layer-id="${data.circle}"]`).click();await expect(page.locator('#mask-section')).toBeVisible();await page.screenshot({path:info.outputPath('section.png')});
 await page.keyboard.press('Control+Alt+KeyM');await expect.poll(async()=>!!(await mask())).toBe(false);await expect(page.locator('#mask-section')).toBeHidden();
});

test('exported HTML and SVG mask auto layout, rotated, text and vector masks alike',async({page},info)=>{
 const build=setup=>{const e=createHeadlessEditor(),get=id=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id),edit=(id,p)=>e.update(JSON.stringify({...get(id),...p}));try{setup(e,edit,get);return JSON.parse(e.snapshot()).shapes;}finally{e.free();}};
 const pair=(e,edit,mask={},type='ellipse',art={})=>{const m=e.add(type,0,0),a=e.add('rectangle',0,0);edit(m,{x:20,y:20,width:120,height:120,fill:'#ffffff',...mask});edit(a,{x:60,y:0,width:140,height:160,fill:'#0000ff',...art});e.toggle_mask(JSON.stringify([m,a]));return {m,a};};
 const scenes={
  plain:build((e,edit)=>pair(e,edit)),
  vector:build((e,edit,get)=>{const {m}=pair(e,edit);edit(m,{mask:'vector',appearance:{opacity:0,corner_radius:0,fill_enabled:true,stroke_enabled:false,stroke_color:'#000000'}});}),
  luminance:build((e,edit)=>{const {m}=pair(e,edit,{fill:'#808080'});edit(m,{mask:'luminance'});}),
  rotated:build((e,edit)=>pair(e,edit,{rotation:30},'rectangle')),
  rotatedGroup:build((e,edit,get)=>{const {m}=pair(e,edit,{},'rectangle');edit(get(m).parent_id,{rotation:25});}),
  text:build((e,edit,get)=>{const {m}=pair(e,edit,{},'text');edit(m,{text:'WW',typography:{...get(m).typography,font_family:'Arial',font_size:70}});}),
  flow:build((e,edit,get)=>{const f=e.add('frame',0,0);edit(f,{x:0,y:0,width:200,height:160,appearance:{opacity:1,corner_radius:0,fill_enabled:false,stroke_enabled:false,stroke_color:'#000000'}});const {m}=pair(e,edit);const g=get(m).parent_id;e.reparent_many(JSON.stringify([g]),f);e.ungroup_many(JSON.stringify([g]));edit(m,{mask:'alpha'});edit(f,{auto_layout:{direction:'horizontal',gap:-60,padding_top:10,padding_right:10,padding_bottom:10,padding_left:10,align:'start',justify:'start',hug_width:false,hug_height:false,wrap:false}});}),
 };
 await page.goto('/editor/project-home.html');
 for(const [name,shapes] of Object.entries(scenes)){
  const html=await page.evaluate(async shapes=>{const {svgDocument}=await import('/editor/export.js'),{compileCssScene}=await import('/editor/css-renderer.js');
   const text=s=>({lines:[{text:s.text,x:0,y:0,width:s.width}],style:s.typography}),box={x:0,y:0,width:240,height:240},result=compileCssScene(shapes,{textLayout:text});
   return {svg:svgDocument(shapes,box,1,null,text),css:result.css,html:result.html};},shapes);
  const view=await page.context().newPage();await view.setViewportSize({width:240,height:240});
  const pixels=async body=>{await view.setContent('<style>body{margin:0;background:#fff;overflow:hidden}svg{display:block}</style>'+body);const png=await view.screenshot({path:info.outputPath(name+(body.startsWith('<svg')?'-svg':'-html')+'.png')});return view.evaluate(async b=>{const i=new Image();i.src='data:image/png;base64,'+b;await i.decode();const c=new OffscreenCanvas(240,240).getContext('2d');c.drawImage(i,0,0);return Array.from(c.getImageData(0,0,240,240).data);},png.toString('base64'));};
  const a=await pixels(html.svg),b=await pixels(`<style>${html.css}</style><div class="px-scene">${html.html}</div>`);await view.close();
  let painted=0,different=0;for(let i=0;i<a.length;i+=4){if(a[i]<250)painted++;if(Math.abs(a[i]-b[i])>60)different++;}
 expect(painted,name+' paints').toBeGreaterThan(400);if(name!=='text')expect(different,name).toBeLessThan(painted*.04);
 }
});
