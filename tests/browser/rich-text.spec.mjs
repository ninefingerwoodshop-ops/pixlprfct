import {test,expect,seed,saved,open} from './fixtures.mjs';
import {initializeEngine,createHeadlessEditor} from '../../mcp/projects.mjs';
await initializeEngine();
function document(){
 const e=createHeadlessEditor();
 try{const id=e.add('text',100,100),s=JSON.parse(e.snapshot()).shapes.find(s=>s.id===id);e.update(JSON.stringify({...s,name:'Words',text:'one two six',fill:'#ff0000',typography:{...s.typography,font_family:'Arial',font_weight:400,font_size:40,sizing:'width'}}));return {body:JSON.stringify({...JSON.parse(e.snapshot()),name:'Browser acceptance'}),id};}finally{e.free();}
}
async function setup(page){
 await page.goto('about:blank');const data=await seed(page,document()),layer=async()=>(await saved(page)).shapes.find(s=>s.id===data.id),field=page.getByRole('textbox',{name:'Edit text on canvas'});
 const edit=async()=>{await page.locator(`[data-layer-id="${data.id}"]`).click();await page.locator('#canvas').focus();await page.keyboard.press('Enter');await expect(field).toBeFocused();};
 const pick=async(start,end)=>{await page.keyboard.press('ControlOrMeta+ArrowLeft');await page.keyboard.press('Home');for(let i=0;i<start;i++)await page.keyboard.press('ArrowRight');for(let i=start;i<end;i++)await page.keyboard.press('Shift+ArrowRight');};
 return {data,layer,field,edit,pick};
}
const weight=page=>page.getByRole('button',{name:/^Weight: /});
test('shortcuts and the weight menu restyle only the selected words',async({page})=>{
 const {data,layer,field,edit,pick}=await setup(page);await edit();await pick(4,7);
 await page.keyboard.press('ControlOrMeta+KeyB');await page.keyboard.press('ControlOrMeta+KeyU');await expect(weight(page)).toHaveAccessibleName(/Bold/);
 await expect(field).toBeFocused();expect(await page.evaluate(()=>getSelection().toString())).toBe('two');
 // The box grows with the bold word, and the invisible editing text lines up with it.
 const sizes=await field.evaluate(el=>({box:el.offsetWidth,text:(()=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().width/(el.getBoundingClientRect().width/el.offsetWidth);})()}));expect(Math.abs(sizes.box-sizes.text)).toBeLessThan(2);
 await pick(8,11);await weight(page).click();await page.getByRole('option',{name:'Extra bold'}).click();await expect(field).toBeFocused();
 await page.keyboard.press('End');await page.keyboard.type('!');await page.keyboard.press('Escape');
 await expect.poll(async()=>(await layer()).text).toBe('one two six!');
 expect((await layer()).text_ranges).toEqual([{start:4,end:7,font_weight:700,decoration:'underline'},{start:8,end:12,font_weight:800}]);
 await expect(weight(page)).toHaveAccessibleName(/Mixed/);
 await page.keyboard.press('ControlOrMeta+KeyZ');await expect.poll(async()=>(await layer()).text_ranges??[]).toEqual([]);await page.keyboard.press('ControlOrMeta+Shift+KeyZ');await expect.poll(async()=>(await layer()).text_ranges?.length).toBe(2);
 await open(page);await page.locator(`[data-layer-id="${data.id}"]`).click();await page.locator('#canvas').focus();await page.keyboard.press('ControlOrMeta+KeyB');
 await expect.poll(async()=>(await layer()).typography.font_weight).toBe(700);expect((await layer()).text_ranges).toEqual([{start:4,end:7,decoration:'underline'}]);
});
test('undo while editing steps back through styling and typing',async({page})=>{
 const {field,edit,pick,layer}=await setup(page);await edit();await pick(0,3);await page.keyboard.press('ControlOrMeta+KeyI');await expect(field.locator('[data-range]')).toHaveCount(1);
 await page.keyboard.press('End');await page.keyboard.type(' end');await expect(field).toHaveText('one two six end');
 await page.keyboard.press('ControlOrMeta+KeyZ');await expect(field).toHaveText('one two six');await expect(field.locator('[data-range]')).toHaveCount(1);
 await page.keyboard.press('ControlOrMeta+KeyZ');await expect(field.locator('[data-range]')).toHaveCount(0);await page.keyboard.press('ControlOrMeta+Shift+KeyZ');await expect(field.locator('[data-range]')).toHaveCount(1);
 await page.keyboard.press('End');await page.keyboard.press('ControlOrMeta+KeyB');await page.keyboard.type(' new');await page.keyboard.press('Escape');
 await expect.poll(async()=>(await layer()).text_ranges).toEqual([{start:0,end:3,italic:true},{start:11,end:15,font_weight:700}]);
});
test('type settings decorate the layer, and both renderers paint it',async({page})=>{
 const {data,layer}=await setup(page);await page.locator(`[data-layer-id="${data.id}"]`).click();
 const widest=async()=>{const png=(await page.screenshot()).toString('base64');return page.evaluate(async png=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);const d=c.getImageData(0,0,i.width,i.height).data;let best=0;for(let y=60;y<900;y++){let run=0;for(let x=300;x<1190;x++){const k=(y*i.width+x)*4;run=d[k]>200&&d[k+1]<60&&d[k+2]<60?run+1:0;best=Math.max(best,run);}}return best;},png);};
 const plain=await widest();await page.getByRole('button',{name:'Type settings'}).click();const underline=page.getByRole('button',{name:'Underline',exact:true});await underline.click();
 await expect(underline).toHaveAttribute('aria-pressed','true');await expect.poll(async()=>(await layer()).typography.decoration).toBe('underline');await page.keyboard.press('Escape');
 expect(await widest()).toBeGreaterThan(plain+100);
 await page.getByRole('button',{name:'CSS canvas',exact:true}).click();await expect.poll(widest).toBeGreaterThan(plain+20);
});
