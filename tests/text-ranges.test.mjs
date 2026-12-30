import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import init,{Editor} from '../web/pkg/pixlprfct_core.js';
import {styleText,commonValue,normalizeRanges,toggleValue,textStyleShortcut} from '../web/text-ranges.js';
import {layoutText,textSvg,textSize,fontCss} from '../web/typography.js';
import {compileCssScene} from '../web/css-renderer.js';
import {pdfTextRuns} from '../web/pdf-text.js';
import {textEditSession} from '../web/text-editing.js';
import {usedFonts} from '../web/google-fonts.js';
await init({module_or_path:await readFile(new URL('../web/pkg/pixlprfct_core_bg.wasm',import.meta.url))});
const base={font_family:'Inter',font_size:10,font_weight:400,align:'left',vertical_align:'top',line_height:1,wrap:true,sizing:'fixed'};
// Bold letters are twice as wide, so a style applied to the wrong words shows.
const measure=(text,style)=>[...text].length*(style?.font_weight>=700?20:10);
const shape=(text,ranges,more={})=>({id:1,kind:'text',name:'T',x:0,y:0,width:1000,height:100,fill:'#000000',text,hidden:false,parent_id:0,appearance:{opacity:1,fill_enabled:true,stroke_enabled:false},...more,typography:{...base,...more.typography},text_ranges:ranges});

test('styling words splits, merges and drops ranges; styling everything changes the base',()=>{
 let t={typography:base,text_ranges:[],length:13};
 t={...t,...styleText(t,{font_weight:700},4,7)};assert.deepEqual(t.text_ranges,[{start:4,end:7,font_weight:700}]);
 t={...t,...styleText(t,{decoration:'underline'},6,10)};
 assert.deepEqual(t.text_ranges,[{start:4,end:6,font_weight:700},{start:6,end:7,font_weight:700,decoration:'underline'},{start:7,end:10,decoration:'underline'}]);
 assert.equal(commonValue(base,t.text_ranges,13,'font_weight',4,7),700);assert.equal(commonValue(base,t.text_ranges,13,'font_weight'),undefined);
 const plain=styleText(t,{decoration:'none'},6,10);assert.deepEqual(plain.text_ranges,[{start:4,end:7,font_weight:700}]);
 const all=styleText(t,{font_weight:500});assert.equal(all.typography.font_weight,500);assert.deepEqual(all.text_ranges,[{start:6,end:10,decoration:'underline'}]);
 assert.deepEqual(normalizeRanges([{start:0,end:2,italic:true},{start:2,end:9,italic:true}],5),[{start:0,end:5,italic:true}]);
});
test('toggles switch on for mixed text and off when all of it matches',()=>{
 const ranges=[{start:0,end:3,font_weight:700}];
 assert.deepEqual(toggleValue(base,ranges,6,'bold',0,6),{font_weight:700});assert.deepEqual(toggleValue(base,ranges,6,'bold',0,3),{font_weight:400});
 assert.deepEqual(toggleValue(base,[],6,'underline',0,6),{decoration:'underline'});assert.deepEqual(toggleValue({...base,decoration:'underline'},[],6,'underline',0,6),{decoration:'none'});
 const key=(key,more={})=>({key,metaKey:true,ctrlKey:false,altKey:false,shiftKey:false,...more});
 assert.equal(textStyleShortcut(key('b')),'bold');assert.equal(textStyleShortcut(key('X',{shiftKey:true})),'strikethrough');assert.equal(textStyleShortcut(key('x')),null);assert.equal(textStyleShortcut(key('b',{metaKey:false})),null);
});
test('lines place each run, wrap by styled widths and keep plain layout rules',()=>{
 const line=layoutText(shape('one two six',[{start:4,end:7,font_weight:700}]),measure).lines[0];
 assert.deepEqual(line.spans.map(s=>[s.text,s.x,s.width]),[['one ',0,40],['two',40,60],[' six',100,40]]);
 const right=layoutText(shape('one two',[{start:4,end:7,font_weight:700}],{typography:{align:'right'}}),measure).lines[0];assert.equal(right.spans[0].x,900);
 for(const text of ['one two  three\n\nfour','supercalifragilistic word','  lead','a\n','👩🏽‍💻👩🏽‍💻 é x'])for(const width of [30,55,80,500]){
  const plain=layoutText(shape(text,[],{width}),measure),rich=layoutText(shape(text,[{start:0,end:1,italic:true}],{width}),measure);
  assert.deepEqual(rich.lines.map(l=>l.text),plain.lines.map(l=>l.text),JSON.stringify([text,width]));assert.equal(rich.height,plain.height);assert.equal(rich.overflow,plain.overflow);
 }
 assert.equal(textSize(shape('ab cd',[{start:0,end:2,font_weight:700}],{typography:{sizing:'width'}}),measure)[0],70);
 assert.equal(layoutText(shape('straße word',[{start:7,end:11,italic:true}],{typography:{text_case:'upper'}}),measure).lines[0].spans[1].text,'WORD');
 assert.deepEqual(layoutText(shape('hello',[{start:2,end:5,italic:true}],{typography:{text_case:'title'}}),measure).lines[0].spans.map(s=>s.text),['He','llo']);
});
test('SVG, CSS, PDF and font loading all carry the ranges',()=>{
 const s=shape('a <b> c',[{start:2,end:5,font_weight:700,italic:true,decoration:'strikethrough'}]),layout=layoutText(s,measure),svg=textSvg(s,layout);
 assert.match(svg,/font-weight="700" font-style="italic" text-decoration="line-through">&lt;b&gt;<\/tspan>/);assert.equal(svg.match(/line-through/g).length,1);
 const {html,css}=(()=>{const r=compileCssScene([s],{textLayout:x=>layoutText(x,measure)});return {html:r.html,css:r.css??r.html};})();
 assert.match(html,/<span class="px-text-1">&lt;b&gt;<\/span>/);assert.match(css,/px-text-1\{font-weight:700;font-style:italic;text-decoration:line-through\}/);
 const runs=pdfTextRuns([s],{x:0,y:0,width:1000,height:100},(_,text,style)=>measure(text,style),()=>8);
 assert.deepEqual(runs.map(r=>[r.text,r.x,r.width]),[['a ',0,20],['<b>',20,60],['c',90,10]]);
 assert.deepEqual(usedFonts([s]).map(f=>f.font_weight),[400,700]);assert.match(fontCss({...base,italic:true}),/^italic 400/);
});
test('a word styled while editing saves with the text as one undo step',t=>{
 const e=new Editor();t.after(()=>e.free());const id=e.add('text',0,0),get=()=>JSON.parse(e.snapshot()).shapes.find(s=>s.id===id);e.update(JSON.stringify({...get(),text:'one two'}));e.clear_history();
 const before=e.snapshot(),session=textEditSession(e,get());session.preview('one two!',{typography:get().typography,text_ranges:[{start:4,end:7,font_weight:800}]});assert.equal(e.snapshot(),before);
 assert.equal(session.commit(),true);assert.deepEqual(get().text_ranges,[{start:4,end:7,font_weight:800}]);
 assert.equal(textEditSession(e,get()).commit(),false);const again=textEditSession(e,get());again.preview(get().text,{typography:get().typography,text_ranges:get().text_ranges});assert.equal(again.commit(),false);
 e.undo();assert.equal(e.snapshot(),before);
});
