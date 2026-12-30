// Styles for part of a text layer. `typography` is the base style; each entry in
// `text_ranges` overrides some of it between two UTF-16 offsets.
const KEYS=['font_weight','italic','decoration','font_size','font_family','fill'];
// The layer's own fill reads as 'base' unless the caller knows it is one solid color.
export const BASE_FILL='base';
const baseValue=(base,key)=>key==='italic'?!!base.italic:key==='decoration'?base.decoration||'none':key==='fill'?base.fill??BASE_FILL:base[key];
const overrides=range=>Object.fromEntries(KEYS.filter(key=>range[key]!=null).map(key=>[key,range[key]]));
const same=(a,b)=>KEYS.every(key=>a[key]===b[key]);

export const isRich=(shape,base)=>!!shape.text_ranges?.length||!!base.decoration;
export const rangeStyle=(base,range)=>{const own=overrides(range),decoration=own.decoration??base.decoration;return {...base,...own,decoration:decoration==='none'?'':decoration??''};};

// Lines keep one height until a range changes the font or its size.
export const isSized=ranges=>!!ranges?.some(r=>r.font_size!=null||r.font_family!=null);
export const withoutFill=ranges=>ranges?.filter(r=>Object.keys(overrides(r)).some(key=>key!=='fill')).map(r=>{const range={...r};delete range.fill;return range;});

// The whole text in order, cut wherever the style changes: {start,end,range}.
export function textSegments(length,ranges=[]){
 const result=[];let at=0;
 for(const r of ranges){const start=Math.min(r.start,length),end=Math.min(r.end,length);if(start>=end)continue;if(start>at)result.push({start:at,end:start,range:{}});result.push({start,end,range:overrides(r)});at=end;}
 if(at<length)result.push({start:at,end:length,range:{}});
 return result;
}
// Segments that never cut through an emoji or accented letter.
const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
export function characterSegments(text,ranges=[]){
 if(!ranges.length)return textSegments(text.length);
 const all=graphemes.segment(text),snap=at=>at>=text.length?text.length:all.containing(at).index;
 return textSegments(text.length,ranges.map(r=>({...r,start:snap(r.start),end:snap(r.end)})));
}
const collect=segments=>{
 const result=[];
 for(const {start,end,range} of segments){
  if(start>=end||!Object.keys(range).length)continue;
  const last=result.at(-1);
  if(last?.end===start&&same(last,range))last.end=end;else result.push({start,end,...range});
 }
 return result;
};
export const normalizeRanges=(ranges,length)=>collect(textSegments(length,ranges));

// The one value every selected character shares, or undefined when they differ.
export function commonValue(base,ranges,length,key,start=0,end=length){
 if(start===end){const before=textSegments(length,ranges).find(s=>s.start<Math.max(1,start)&&s.end>=start);return before?.range[key]??baseValue(base,key);}
 const values=new Set(textSegments(length,ranges).filter(s=>s.start<end&&s.end>start).map(s=>s.range[key]??baseValue(base,key)));
 return values.size>1?undefined:values.size?[...values][0]:baseValue(base,key);
}

// Restyles part of the text. Styling all of it changes the base style, as it
// does when the whole layer is selected; a color for all of it comes back as
// `fill` because the layer stores that outside its typography. A null value
// returns the words to the layer's own style.
export function styleText({typography,text_ranges=[],length,fill:baseFill},patch,start=0,end=length){
 const own={...typography,fill:baseFill};
 if(start<=0&&end>=length){
  const {fill,...rest}=patch,base=Object.fromEntries(Object.entries(rest).filter(([,value])=>value!=null));if(base.decoration==='none')base.decoration='';
  return {...(fill?{fill}:{}),typography:{...typography,...base},text_ranges:collect(textSegments(length,text_ranges).map(s=>({...s,range:Object.fromEntries(Object.entries(s.range).filter(([key])=>!(key in patch)))})))};
 }
 const cut=textSegments(length,text_ranges).flatMap(s=>[[s.start,Math.min(s.end,start)],[Math.max(s.start,start),Math.min(s.end,end)],[Math.max(s.start,end),s.end]].filter(([a,b])=>a<b).map(([a,b])=>{
  const range=a>=start&&b<=end?{...s.range,...patch}:s.range;
  return {start:a,end:b,range:Object.fromEntries(Object.entries(range).filter(([key,value])=>value!=null&&value!==baseValue(own,key)))};
 }));
 return {typography,text_ranges:collect(cut)};
}

// Bold, italic and decoration switch on unless every selected character has them.
export function toggleValue(base,ranges,length,name,start,end){
 if(name==='bold'){const segments=textSegments(length,ranges).filter(s=>start===end||s.start<end&&s.end>start),bold=segments.length?segments.every(s=>(s.range.font_weight??base.font_weight)>=700):base.font_weight>=700;return {font_weight:bold?400:700};}
 if(name==='italic')return {italic:commonValue(base,ranges,length,'italic',start,end)!==true};
 return {decoration:commonValue(base,ranges,length,'decoration',start,end)===name?'none':name};
}
export function textStyleShortcut(event){
 if(!(event.metaKey||event.ctrlKey)||event.altKey)return null;
 const key=event.key.toLowerCase();
 if(event.shiftKey)return key==='x'?'strikethrough':null;
 return {b:'bold',i:'italic',u:'underline'}[key]??null;
}
