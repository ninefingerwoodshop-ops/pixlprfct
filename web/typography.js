const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
export const letterSpacing=style=>(style.letter_spacing??0)*(style.letter_spacing_unit==='%'?style.font_size/100:1);
export const textTransform=style=>({upper:'uppercase',lower:'lowercase',title:'capitalize'}[style.text_case]??'none');
export function displayedText(text,style){
 if(style.text_case==='upper')return text.toUpperCase();
 if(style.text_case==='lower')return text.toLowerCase();
 if(style.text_case==='title')return text.replace(/(^|[^\p{L}\p{N}])(\p{L})/gu,(_,before,letter)=>before+letter.toUpperCase());
 return text;
}
export const spacedMeasure=(measure,style)=>letterSpacing(style)?(value,own)=>Math.max(0,measure(value,own)+[...graphemes.segment(value)].length*letterSpacing(own??style)):measure;
// Measures text in the base style, or in the style of one range.
// `baseline` places that style's text in its own line box.
export function fontMeasure(ctx,base){let last;const measure=(text,style=base)=>{if(style!==last){ctx.font=fontCss(style);last=style;}return ctx.measureText(text).width;};measure.baseline=style=>fontBaseline(style,ctx);return measure;}

export function textStyle(shape) {
  const style = shape.typography || { font_size: Math.max(10, Math.min(72, shape.height * .66)), font_family: 'Manrope', font_weight: 600, align: 'left', line_height: 1.2, wrap: false };
  return {...style, sizing:style.sizing||'fixed', wrap:style.sizing==='width'?shape.layout_item?.max_width!=null:style.sizing==='height'?true:style.wrap};
}

export function textSize(shape, measure) {
  const style=textStyle(shape),widthOf=spacedMeasure(measure,style);
  const natural=style.sizing==='width'?Math.max(1,Math.ceil(Math.max(...(isRich(shape,style)?richParagraphs(shape,style).map(({pieces})=>piecesWidth(pieces,widthOf)):displayedText(shape.text,style).replace(/\r\n?/g,'\n').split('\n').map(line=>widthOf(line)))))):shape.width;
  const width=Math.min(shape.layout_item?.max_width??1e6,Math.max(shape.layout_item?.min_width??1,natural));
  return [width,Math.max(1,Math.ceil(layoutText({...shape,width},measure).height))];
}

// CSS centers the font's ascent/descent within each complete line box. Canvas
// "top" and SVG "text-before-edge" use different font origins, so use an
// explicit alphabetic baseline for every painted representation instead.
export function fontBaseline(style, ctx) {
  let metrics={};
  if(ctx){ctx.save();ctx.font=fontCss(style);ctx.textBaseline='alphabetic';metrics=ctx.measureText('Hg');ctx.restore();}
  const ascent=Number.isFinite(metrics.fontBoundingBoxAscent)?metrics.fontBoundingBoxAscent:style.font_size*.8;
  const descent=Number.isFinite(metrics.fontBoundingBoxDescent)?metrics.fontBoundingBoxDescent:style.font_size*.2;
  return (style.font_size*(style.line_height??1.2)-ascent-descent)/2+ascent;
}

export function textBaseline(shape, ctx) {
  const style=textStyle(shape),baseline=fontBaseline(style,ctx);
  ctx.save();
  const layout=layoutText(shape,fontMeasure(ctx,style),baseline);ctx.restore();
  // Auto sizing has not yet committed its new height during engine measurement.
  return baseline+layout.lines[0].y-shape.y-(style.sizing==='fixed'?0:layout.offset);
}

export function resizeText(shape, widthChanged, heightChanged) {
  if(shape.kind!=='text')return shape;
  const style=textStyle(shape),sizing=heightChanged?'fixed':widthChanged&&style.sizing==='width'?'height':style.sizing;
  return {...shape,typography:{...style,sizing},layout_item:{...shape.layout_item,fill_width:widthChanged?false:!!shape.layout_item?.fill_width,fill_height:heightChanged?false:!!shape.layout_item?.fill_height,absolute:!!shape.layout_item?.absolute}};
}

const familyCss=style=>style.font_family === 'monospace' ? 'monospace' : `"${style.font_family}", ${style.font_family === 'Georgia' ? 'serif' : 'sans-serif'}`;
export function fontCss(style) {
  return `${style.italic?'italic ':''}${style.font_weight} ${style.font_size}px ${familyCss(style)}`;
}

// Measure is injected so the same line layout drives Canvas and SVG output.
// Hard line breaks and blank lines are retained. Long words break at grapheme
// boundaries, avoiding split emoji and combining marks.
export function layoutText(shape, measure, baseline=fontBaseline(textStyle(shape))) {
  const style = textStyle(shape), lines = [],baselineOf=measure.baseline??(own=>fontBaseline(own));measure=spacedMeasure(measure,style);
  if(isRich(shape,style))return richLayout(shape,style,measure,baseline,baselineOf);
  const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  for (const paragraph of displayedText(shape.text,style).replace(/\r\n?/g, '\n').split('\n')) {
    if (!style.wrap || !paragraph) { lines.push(paragraph); continue; }
    let line = '', paragraphStart=lines.length;
    for (const token of paragraph.match(/\S+|\s+/gu) || []) {
      if (measure(line + token) <= shape.width) { line += token; continue; }
      if (line) { lines.push(line.trimEnd()); line = ''; }
      if (!token.trim()) continue;
      for (const { segment } of segmenter.segment(token)) {
        if (line && measure(line + segment) > shape.width) { lines.push(line); line = ''; }
        line += segment;
      }
    }
    if (line || lines.length===paragraphStart) lines.push(line.trimEnd());
  }
  const step = style.font_size * style.line_height;
  const height = lines.length * step;
  const fraction = style.align === 'center' ? .5 : style.align === 'right' ? 1 : 0;
  const verticalOffset=Math.max(0,shape.height-height)*(style.vertical_align==='center'?.5:style.vertical_align==='bottom'?1:0);
  return {
    style, height, baseline, offset: verticalOffset,
    overflow: height > shape.height + .01 || lines.some(line => measure(line) > shape.width + .01),
    lines: lines.map((text, index) => ({ text, x: shape.x + fraction * shape.width, y: shape.y + verticalOffset + index * step })),
  };
}

// Paragraphs as runs of one style, with letter case already applied. `end` is
// the style of the line break, which sizes the line it closes and blank lines.
function richParagraphs(shape,style){
 const paragraphs=[{pieces:[],end:style}],text=shape.text;
 for(const {start,end,range} of characterSegments(text,shape.text_ranges)){
  const own=rangeStyle(style,range),raw=text.slice(start,end),before=/[\p{L}\p{N}]$/u.test(text.slice(0,start))?'A':' ';
  const shown=style.text_case==='title'?displayedText(before+raw,style).slice(1):displayedText(raw,style);
  for(const [index,part] of shown.replace(/\r\n?/g,'\n').split('\n').entries()){if(index){paragraphs.at(-1).end=own;paragraphs.push({pieces:[],end:own});}if(part){const last=paragraphs.at(-1);last.pieces.push({text:part,style:own});last.end=own;}}
 }
 return paragraphs;
}
const join=(pieces,next)=>{const result=pieces.slice();for(const p of next){const end=result.at(-1);if(end&&end.style===p.style)result[result.length-1]={...end,text:end.text+p.text};else result.push(p);}return result;};
const piecesWidth=(pieces,widthOf)=>pieces.reduce((sum,p)=>sum+widthOf(p.text,p.style),0);
function trimPieces(pieces){const result=pieces.slice();while(result.length){const last=result.at(-1),text=last.text.trimEnd();if(text){result[result.length-1]={...last,text};break;}result.pop();}return result;}
// The words and spaces of a paragraph; a word can span several styles.
function richTokens(pieces){
 const text=pieces.map(p=>p.text).join(''),tokens=[];let piece=0,offset=0;
 for(const token of text.match(/\S+|\s+/gu)??[]){
  let left=token.length;const own=[];
  while(left){const p=pieces[piece],take=Math.min(left,p.text.length-offset);own.push({text:p.text.slice(offset,offset+take),style:p.style});left-=take;offset+=take;if(offset===p.text.length){piece++;offset=0;}}
  tokens.push({space:!token.trim(),pieces:own});
 }
 return tokens;
}
// The same wrapping rules as plain text, over runs of different styles.
function richLayout(shape,style,widthOf,baseline,baselineOf){
 const rows=[],fits=pieces=>piecesWidth(pieces,widthOf)<=shape.width,step=style.font_size*style.line_height,sized=isSized(shape.text_ranges);
 // `styles` also counts trimmed spaces and the line break, as CSS does.
 const push=(pieces,all=pieces)=>rows.push({pieces,styles:new Set(all.map(p=>p.style))});
 for(const {pieces:paragraph,end} of richParagraphs(shape,style)){
  if(!style.wrap||!paragraph.length){push(paragraph);rows.at(-1).styles.add(end);continue;}
  let line=[];const first=rows.length;
  for(const token of richTokens(paragraph)){
   const next=join(line,token.pieces);if(fits(next)){line=next;continue;}
   if(line.length){push(trimPieces(line),line);line=[];}
   if(token.space){for(const p of token.pieces)rows.at(-1)?.styles.add(p.style);continue;}
   for(const p of token.pieces)for(const {segment} of graphemes.segment(p.text)){
    const grown=join(line,[{text:segment,style:p.style}]);
    if(line.length&&!fits(grown)){push(line);line=[{text:segment,style:p.style}];}else line=grown;
   }
  }
  if(line.length||rows.length===first)push(trimPieces(line),line);
  rows.at(-1).styles.add(end);
 }
 // Every run sits on one baseline; the tallest above and below set the height.
 const heights=rows.map(({styles})=>{
  if(!sized)return [baseline,step-baseline];
  let above=0,below=0;for(const own of styles){const up=own===style?baseline:baselineOf(own);above=Math.max(above,up);below=Math.max(below,own.font_size*own.line_height-up);}
  return [above,below];
 });
 const height=sized?heights.reduce((sum,[a,b])=>sum+a+b,0):rows.length*step,fraction=style.align==='center'?.5:style.align==='right'?1:0;
 const offset=Math.max(0,shape.height-height)*(style.vertical_align==='center'?.5:style.vertical_align==='bottom'?1:0);
 let widest=0,top=shape.y+offset;
 const lines=rows.map(({pieces},index)=>{
  const width=piecesWidth(pieces,widthOf),x=shape.x+fraction*shape.width;let left=x-fraction*width;widest=Math.max(widest,width);
  const spans=pieces.map(p=>{const span={text:p.text,style:p.style,x:left,width:widthOf(p.text,p.style)};left+=span.width;return span;});
  // `y` plus the layout's baseline is where this line's letters sit.
  const y=sized?top+heights[index][0]-baseline:shape.y+offset+index*step;top+=heights[index][0]+heights[index][1];
  return {text:pieces.map(p=>p.text).join(''),x,y,spans};
 });
 return {style,height,baseline,offset,overflow:height>shape.height+.01||widest>shape.width+.01,lines};
}
// Canvas has no text decoration, so the line is painted as a bar.
export function decorationBar(span,baseline){
 const size=span.style.font_size,height=Math.max(size/16,.5);
 return {x:span.x,y:baseline+(span.style.decoration==='underline'?size*.1:-size*.3)-(span.style.decoration==='underline'?0:height/2),width:span.width,height};
}
const decorationCss=style=>({underline:'underline',strikethrough:'line-through'}[style.decoration]??'none');
export const spanCss=style=>`font-weight:${style.font_weight};font-style:${style.italic?'italic':'normal'};text-decoration:${decorationCss(style)}`;
export const spanSizeCss=(style,size=style.font_size+'px')=>`font-family:${familyCss(style)};font-size:${size};line-height:${style.line_height};letter-spacing:${letterSpacing(style)}px`;
const spanSvg=(span,y,base)=>`<tspan x="${span.x}" y="${y}"${span.style.font_family!==base.font_family?` font-family="${escapeXml(span.style.font_family)}"`:''}${span.style.font_size!==base.font_size?` font-size="${span.style.font_size}"${letterSpacing(span.style)!==letterSpacing(base)?` letter-spacing="${letterSpacing(span.style)}"`:''}`:''}${span.style.fill?` fill="${span.style.fill}"`:''} font-weight="${span.style.font_weight}"${span.style.italic?' font-style="italic"':''}${span.style.decoration?` text-decoration="${decorationCss(span.style)}"`:''}>${escapeXml(span.text)}</tspan>`;

export function escapeXml(value) { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c])); }

export const textSvg=(shape,layout)=>flipSvg(shape,textMarkup(shape,layout));
function textMarkup(shape, layout) {
  const { style, lines, baseline=fontBaseline(layout.style) } = layout;
  if(shape.editor_meta?.text_path){const p=shape.editor_meta.text_path,points=p.reverse?[...p.points].reverse():p.points,d=points.map(([x,y],i)=>(i?'L':'M')+(shape.x+x*shape.width)+' '+(shape.y+y*shape.height)).join(' '),offset=style.align==='center'?50:style.align==='right'?100:p.offset*100;return `<defs><path id="text-path-${shape.id}" d="${d}"/></defs><text ${paintAttributes(shape)} font-family="${escapeXml(style.font_family)}" font-size="${style.font_size}" font-weight="${style.font_weight}"${style.italic?' font-style="italic"':''}${letterSpacing(style)?` letter-spacing="${letterSpacing(style)}"`:""} text-anchor="${style.align==='center'?'middle':style.align==='right'?'end':'start'}"><textPath href="#text-path-${shape.id}" startOffset="${offset}%">${escapeXml(displayedText(shape.text,style))}</textPath></text>`;}

  const anchor = { left: 'start', center: 'middle', right: 'end' }[style.align];
  return `<clipPath id="clip${shape.id}"><rect x="${shape.x}" y="${shape.y}" width="${shape.width}" height="${shape.height}"/></clipPath><text clip-path="url(#clip${shape.id})" ${paintAttributes(shape)} font-family="${escapeXml(style.font_family)}" font-size="${style.font_size}" font-weight="${style.font_weight}"${style.italic?' font-style="italic"':''}${letterSpacing(style)?` letter-spacing="${letterSpacing(style)}"`:""} text-anchor="${lines[0]?.spans?'start':anchor}" dominant-baseline="alphabetic" xml:space="preserve">${lines.map(line => line.spans?line.spans.map(span=>spanSvg(span,line.y+baseline,style)).join(''):`<tspan x="${line.x}" y="${line.y+baseline}">${escapeXml(line.text)}</tspan>`).join('')}</text>`;
}
import {paintAttributes} from './appearance.js';
import {flipSvg} from './flip.js';
import {isRich,isSized,rangeStyle,characterSegments} from './text-ranges.js';
