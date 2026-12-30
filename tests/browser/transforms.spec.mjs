import {test,expect,seed,saved,open} from './fixtures.mjs';
import {initializeEngine,createHeadlessEditor} from '../../mcp/projects.mjs';
await initializeEngine();
// A picture that is red on the left and blue on the right.
const halves='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="10"><rect width="10" height="10" fill="#ff0000"/><rect x="10" width="10" height="10" fill="#0000ff"/></svg>').toString('base64');
async function document(page){
 const png=await page.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=20;c.height=10;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/png');},halves);
 const e=createHeadlessEditor(),get=id=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id);
 try{
  const base=get(e.add('rectangle',0,0));e.remove(base.id);
  const photo=e.insert(JSON.stringify({...base,id:0,kind:'image',name:'Photo',x:100,y:100,width:200,height:100,image:{data_url:png,width:20,height:10,mode:'fill',zoom:1,offset_x:.5,offset_y:.5}}));
  const card=e.insert(JSON.stringify({...base,id:0,name:'Card',x:100,y:260,width:200,height:100,fill:'#00ff00',stroke_width:20,appearance:{opacity:1,corner_radius:0,fill_enabled:true,stroke_enabled:true,stroke_color:'#ff00ff',stroke_alignment:'inside'}}));
  return {body:JSON.stringify({...JSON.parse(e.snapshot()),name:'Browser acceptance'}),photo,card};
 }finally{e.free();}
}
// On-screen boxes of each pure colour.
async function boxes(page){
 const png=(await page.screenshot()).toString('base64');
 return page.evaluate(async png=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);const d=c.getImageData(0,0,i.width,i.height).data,found={};
  for(let y=60;y<i.height-90;y++)for(let x=300;x<1190;x++){const k=(y*i.width+x)*4,[r,g,b]=[d[k],d[k+1],d[k+2]],name=r>240&&g<15&&b<15?'red':b>240&&r<15&&g<15?'blue':g>240&&r<15&&b<15?'green':null;if(!name)continue;const f=found[name]??={l:x,r:x,t:y,b:y};f.l=Math.min(f.l,x);f.r=Math.max(f.r,x);f.t=Math.min(f.t,y);f.b=Math.max(f.b,y);}return found;},png);
}
test('flip by shortcut and button paints mirrored in both renderers, and reopens',async({page})=>{
 await page.goto('about:blank');const data=await seed(page,await document(page));
 const layer=async()=>(await saved(page)).shapes.find(s=>s.id===data.photo);
 let b=await boxes(page);expect(b.red.l).toBeLessThan(b.blue.l);
 await page.locator(`[data-layer-id="${data.photo}"]`).click();await page.locator('#canvas').focus();await page.keyboard.press('Shift+KeyH');
 await expect.poll(async()=>(await layer()).flip).toBe('horizontal');b=await boxes(page);expect(b.blue.l).toBeLessThan(b.red.l);
 await page.getByRole('button',{name:'CSS canvas',exact:true}).click();await expect.poll(async()=>{const c=await boxes(page);return c.blue&&c.red&&c.blue.l<c.red.l;}).toBe(true);
 await open(page);b=await boxes(page);expect(b.blue.l).toBeLessThan(b.red.l);
 await page.locator(`[data-layer-id="${data.photo}"]`).click();await page.getByRole('button',{name:'Flip horizontal',exact:true}).filter({visible:true}).click();
 await expect.poll(async()=>(await layer()).flip??'').toBe('');
 // A selection turns around its shared centre from the multi-selection panel.
 await page.locator(`[data-layer-id="${data.card}"]`).click({modifiers:['ControlOrMeta']});await page.getByRole('button',{name:'Rotate 90° right',exact:true}).filter({visible:true}).click();
 await expect.poll(async()=>(await layer()).rotation).toBe(-90);expect(await layer()).toMatchObject({x:330,y:130});
});
test('Outline stroke by shortcut keeps the picture and undoes in one step',async({page})=>{
 await page.goto('about:blank');const data=await seed(page,await document(page));const before=await page.locator('#canvas').screenshot();
 await page.locator(`[data-layer-id="${data.card}"]`).click();await page.locator('#canvas').focus();await page.keyboard.press('ControlOrMeta+Alt+KeyO');
 await expect.poll(async()=>(await saved(page)).shapes.map(s=>s.name)).toEqual(['Photo','Card','Card (Stroke)']);
 await page.keyboard.press('Escape');expect(before.length).toBeGreaterThan(0);const b=await boxes(page);expect(b.green).toBeTruthy();
 await page.keyboard.press('ControlOrMeta+KeyZ');await expect.poll(async()=>(await saved(page)).shapes.length).toBe(2);
});
test('Alt-drag leaves the original and drops one selected copy; releasing Alt moves instead',async({page})=>{
 await page.goto('about:blank');const data=await seed(page,await document(page)),cards=async()=>(await saved(page)).shapes.filter(s=>s.name==='Card');
 const start=(await boxes(page)).green,x=(start.l+start.r)/2,y=(start.t+start.b)/2;
 await page.keyboard.down('Alt');await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+90,{steps:4});
 const during=(await boxes(page)).green;expect(during.l).toBe(start.l);expect(during.b).toBeGreaterThan(start.b+60);
 await page.mouse.up();await page.keyboard.up('Alt');
 await expect.poll(async()=>(await cards()).length).toBe(2);const [original,copy]=await cards();expect(original).toMatchObject({id:data.card,x:100,y:260});expect(copy.x).toBeGreaterThan(100);expect(copy.y).toBeGreaterThan(260);
 await expect(page.locator(`[data-layer-id="${copy.id}"]`)).toHaveClass(/selected|active/);
 await page.keyboard.press('ControlOrMeta+KeyZ');await expect.poll(async()=>(await cards()).length).toBe(1);
 await page.keyboard.down('Alt');await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+60,y+90,{steps:4});await page.keyboard.up('Alt');await page.mouse.up();
 await expect.poll(async()=>(await cards())[0].y).toBeGreaterThan(260);expect((await cards()).length).toBe(1);
});
