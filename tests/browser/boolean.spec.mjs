import {test,expect,seed,saved,open} from './fixtures.mjs';
import {initializeEngine,createHeadlessEditor} from '../../mcp/projects.mjs';
await initializeEngine();
function shapes(){const e=createHeadlessEditor(),get=id=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id);try{
 const square=e.add('rectangle',100,100),circle=e.add('ellipse',200,200);
 e.update(JSON.stringify({...get(square),name:'Square',x:100,y:100,width:200,height:200,fill:'#ff0000'}));e.update(JSON.stringify({...get(circle),name:'Circle',x:150,y:150,width:100,height:100,fill:'#0000ff'}));
 return {body:JSON.stringify({...JSON.parse(e.snapshot()),name:'Browser acceptance'}),square,circle};}finally{e.free();}}
const both=async(page,data)=>{await page.locator(`[data-layer-id="${data.square}"]`).click();await page.locator(`[data-layer-id="${data.circle}"]`).click({modifiers:['ControlOrMeta']});};
test('combine, switch, undo, reopen and flatten shapes from the menu and shortcuts',async({page},info)=>{
 const data=await seed(page,shapes());await both(page,data);
 await page.getByRole('button',{name:'Boolean operations',exact:true}).click();await expect(page.getByRole('menuitem')).toHaveCount(5);await page.screenshot({path:info.outputPath('menu.png')});
 await page.getByRole('menuitem',{name:/^Subtract/}).click();
 const layer=async()=>(await saved(page)).shapes.find(s=>s.boolean);
 await expect.poll(async()=>(await layer())?.boolean).toBe('subtract');let shape=await layer();expect(shape).toMatchObject({name:'Subtract',fill:'#ff0000',width:200,height:200});expect(shape.subpaths).toHaveLength(1);
 await expect(page.locator('#selection-caption')).toHaveText('Subtract');
 await page.screenshot({path:info.outputPath('subtract.png')});
 await page.keyboard.press('Alt+Shift+KeyE');await expect.poll(async()=>(await layer()).boolean).toBe('exclude');expect((await layer()).name).toBe('Exclude');
 await page.keyboard.press('ControlOrMeta+z');await expect.poll(async()=>(await layer()).boolean).toBe('subtract');
 await open(page);await page.locator(`[data-layer-id="${shape.id}"]`).click();await page.keyboard.press('Alt+Shift+KeyF');
 await expect.poll(async()=>(await saved(page)).shapes.length).toBe(1);const [flat]=(await saved(page)).shapes;expect(flat).toMatchObject({kind:'pen',name:'Subtract'});expect(flat.subpaths).toHaveLength(1);
 await page.screenshot({path:info.outputPath('flattened.png')});
});
