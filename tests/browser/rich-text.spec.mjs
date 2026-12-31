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
test('size, font and fill controls change only the selected words',async({page})=>{
 const {data,layer,field,edit,pick}=await setup(page);await edit();await pick(4,7);const size=page.getByLabel('Font size',{exact:true}),hex=page.getByLabel('Fill 1 hex'),plain=(await layer()).height;
 await size.fill('80');await size.press('Enter');await expect(field).toBeFocused();expect(await page.evaluate(()=>getSelection().toString())).toBe('two');
 await hex.fill('0000FF');await hex.press('Enter');await expect(hex).toHaveValue('0000FF');
 const font=page.getByRole('combobox',{name:'Font family'});await font.fill('Georgia');await font.press('Enter');await expect(field).toBeFocused();
 // The invisible editing text keeps the painted text's height and width.
 const box=await field.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);const scale=el.getBoundingClientRect().width/el.offsetWidth;return {w:el.offsetWidth-r.getBoundingClientRect().width/scale,text:Math.max(...[...el.children].map(c=>c.getBoundingClientRect().height))/scale};});expect(Math.abs(box.w)).toBeLessThan(2);expect(box.text).toBeGreaterThan(70);
 await page.keyboard.press('End');await page.keyboard.type('!');await expect(size).toHaveValue('40');await expect(hex).toHaveValue('FF0000');
 await page.keyboard.press('Escape');await expect.poll(async()=>(await layer()).text_ranges).toEqual([{start:4,end:7,font_size:80,font_family:'Georgia',fill:'#0000ff'}]);
 const wide=await layer();expect(wide.fill).toBe('#ff0000');expect(wide.height).toBeGreaterThan(plain*1.8);
 await expect(size).toHaveAttribute('placeholder','Mixed');await expect(size).toHaveValue('');await expect(font).toHaveAttribute('placeholder','Mixed');await expect(page.getByText('Click + to replace mixed content')).toBeVisible();
 // Both renderers paint the same words in the same place.
 const blue=async()=>{const png=(await page.screenshot()).toString('base64');return page.evaluate(async png=>{const i=new Image();i.src='data:image/png;base64,'+png;await i.decode();const c=new OffscreenCanvas(i.width,i.height).getContext('2d');c.drawImage(i,0,0);const d=c.getImageData(0,0,i.width,i.height).data,b=[1e9,1e9,0,0];for(let y=60;y<900;y++)for(let x=300;x<1190;x++){const k=(y*i.width+x)*4;if(d[k]<40&&d[k+1]<40&&d[k+2]>220){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);}}return b;},png);};
 const canvas=await blue();expect(canvas[2]).toBeGreaterThan(canvas[0]+40);await page.getByRole('button',{name:'CSS canvas',exact:true}).click();
 await expect.poll(async()=>Math.max(...(await blue()).map((v,i)=>Math.abs(v-canvas[i])))).toBeLessThan(3);await page.getByRole('button',{name:'CSS canvas',exact:true}).click();
 await page.getByRole('button',{name:'Add fill',exact:true}).click();await expect.poll(async()=>(await layer()).text_ranges).toEqual([{start:4,end:7,font_size:80,font_family:'Georgia'}]);await expect(hex).toHaveValue('FF0000');
 await size.fill('20');await size.press('Enter');await expect.poll(async()=>(await layer()).text_ranges).toEqual([{start:4,end:7,font_family:'Georgia'}]);
});
test('the color picker follows the words, and undo treats a drag as one change',async({page})=>{
 const {layer,field,edit,pick}=await setup(page);await edit();await pick(0,3);await page.getByRole('button',{name:'Fill 1 color picker'}).click();
 const picker=page.getByRole('dialog',{name:'Fill paint'}),hex=picker.getByLabel('Fill picker hex');await hex.fill('00FF00');await hex.press('Enter');await expect(picker).toBeVisible();await expect(field.locator('[data-range]')).toHaveCount(1);
 await picker.getByLabel('Fill picker opacity').fill('50');await picker.getByLabel('Fill picker opacity').press('Enter');await expect(page.getByText(/only have a solid color/)).toBeVisible();
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');await expect(picker).toBeHidden();await field.focus();await page.keyboard.press('ControlOrMeta+KeyZ');await expect(field.locator('[data-range]')).toHaveCount(0);await page.keyboard.press('ControlOrMeta+Shift+KeyZ');await page.keyboard.press('Escape');
 await expect.poll(async()=>(await layer()).text_ranges).toEqual([{start:0,end:3,fill:'#00ff00'}]);expect((await layer()).appearance?.fill_opacity??1).toBe(1);
 await edit();await page.keyboard.press('ControlOrMeta+KeyA');await page.getByLabel('Font size',{exact:true}).fill('60');await page.getByLabel('Font size',{exact:true}).press('Enter');await page.keyboard.press('ControlOrMeta+KeyA');await page.keyboard.type('New');await page.keyboard.press('Escape');
 await expect.poll(async()=>(await layer()).text).toBe('New');expect((await layer()).typography.font_size).toBe(60);
});
