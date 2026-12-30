import {flipScale} from './flip.js';
import {fontCss, textStyle, letterSpacing, textTransform, spanCss, spanSizeCss} from './typography.js';
import {plainFill, withSolidFill} from './paints.js';
import {normalizeRanges, rangeStyle, textSegments, isSized, styleText, toggleValue, textStyleShortcut} from './text-ranges.js';

// Keep layout previews out of document history. A completed editing session is
// one document undo step; native text undo remains available while typing.
const styledShape=(shape,{fill,...styles},text)=>({...(fill?withSolidFill(shape,fill):shape),...styles,text});
export function textEditSession(editor, shape) {
  shape=structuredClone(shape);
  let text=shape.text, styles={}, document=JSON.parse(editor.snapshot());
  return {
    id:shape.id,
    get text(){return text;},
    get document(){return document;},
    // `next` holds the typography, ranges and layer color set while editing.
    preview(value,next=styles){
      value=value.replace(/\r\n?/g,'\n');
      if(new TextEncoder().encode(value).length>10_000)throw new Error('This text is too long for one layer. Split it into smaller text layers.');
      const preview=JSON.parse(editor.preview_update_many(JSON.stringify([styledShape(shape,next,value)])));
      text=value;styles=next;document=preview;return preview;
    },
    commit(){
      if(!text){editor.remove_many(JSON.stringify([shape.id]));return true;}
      const styled=['typography','text_ranges'].some(key=>key in styles&&JSON.stringify(styles[key])!==JSON.stringify(shape[key]??(key==='text_ranges'?[]:null)))||!!styles.fill;
      if(text!==shape.text||styled)editor.update(JSON.stringify(styledShape(shape,styles,text)));return text!==shape.text||styled;
    },
  };
}

// Chromium normally uses literal newlines in plaintext-only editors. Handle
// block/BR markup too, including the final placeholder BR used for an empty line.
export const editableText=root=>editableContent(root).text;
// Styled words sit in spans that carry their overrides, so typing inside one
// keeps its style.
export function editableContent(root) {
  let result='';const ranges=[];
  const walk=(parent,own)=>{
    let previousBlock=false;
    for(const [index,node] of [...parent.childNodes].entries()){
      const block=['DIV','P'].includes(node.nodeName);
      if(index>0&&(block||previousBlock))result+='\n';
      if(node.nodeType===3){const start=result.length;result+=node.nodeValue;if(own&&result.length>start)ranges.push({...own,start,end:result.length});}
      else if(node.nodeName==='BR'){
        if(node.nextSibling)result+='\n';
      }else walk(node,node.dataset?.range?JSON.parse(node.dataset.range):own);
      previousBlock=block;
    }
  };
  walk(root,null);
  const text=result.replace(/\r\n?/g,'\n');return {text,ranges:text===result?normalizeRanges(ranges,text.length):[]};
}

export function textWordRange(text, offset) {
  const words=[...new Intl.Segmenter(undefined,{granularity:'word'}).segment(text)];
  const word=words.find(w=>offset>=w.index&&offset<w.index+w.segment.length)??words.at(-1);
  return word?[word.index,word.index+word.segment.length]:[0,0];
}

export function drawnText(start,end,zoom=1) {
  const dragged=Math.hypot(end.x-start.x,end.y-start.y)*zoom>4;
  return {id:0,kind:'text',name:'Text',x:dragged?Math.min(start.x,end.x):start.x,y:dragged?Math.min(start.y,end.y):start.y,
    width:dragged?Math.max(1,Math.abs(end.x-start.x)):1,height:dragged?Math.max(1,Math.abs(end.y-start.y)):32,
    fill:'#000000',text:'',hidden:false,typography:{sizing:dragged?'fixed':'width',font_size:32,font_family:'Manrope',font_weight:600,align:'left',line_height:1.2,wrap:true}};
}

export function mountTextEditor(canvas,{input,finish,zoom,selectionChanged=()=>{}}) {
  const host=document.createElement('div');host.className='canvas-text-editor';host.hidden=true;
  const field=document.createElement('div');field.className='canvas-text-input';field.contentEditable='plaintext-only';field.setAttribute('role','textbox');field.setAttribute('aria-multiline','true');field.setAttribute('aria-label','Edit text on canvas');field.setAttribute('aria-describedby','hint');field.spellcheck=false;
  host.append(field);canvas.after(host);
  let composing=false,sized=false,fill,newFill,base=null,selected=[0,0],pending=null,undo=[],redo=[],last=null;
  // `fill` is the layer's own color, `newFill` the one chosen for all of it here.
  const content=()=>({...editableContent(field),typography:base,fill,newFill});
  const offsetOf=(node,offset)=>{const range=document.createRange();range.selectNodeContents(field);range.setEnd(node,offset);return editableContent(range.cloneContents()).text.length;};
  const readSelection=()=>{const s=getSelection();if(!s.rangeCount||!field.contains(s.anchorNode)||!field.contains(s.focusNode))return;const r=s.getRangeAt(0),next=[offsetOf(r.startContainer,r.startOffset),offsetOf(r.endContainer,r.endOffset)];if(next[0]!==selected[0]||next[1]!==selected[1]){selected=next;if(selected[0]!==selected[1])pending=null;selectionChanged();}};
  const pointAt=offset=>{const walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);let node,left=offset,end=null;while((node=walker.nextNode())){end=node;if(left<=node.length)return [node,left];left-=node.length;}return end?[end,end.length]:[field,0];};
  const select=([start,end])=>{const range=document.createRange();range.setStart(...pointAt(start));range.setEnd(...pointAt(end));const s=getSelection();s.removeAllRanges();s.addRange(range);selected=[start,end];};
  // With mixed sizes the field has no line height of its own and every word sits
  // in a span, so each line is as tall as its words.
  const write=({text,ranges})=>{
    sized=isSized(ranges);
    field.replaceChildren(...textSegments(text.length,ranges).map(({start,end,range})=>{const words=document.createTextNode(text.slice(start,end));if(!sized&&!Object.keys(range).length)return words;const span=document.createElement('span');span.dataset.range=JSON.stringify(range);span.append(words);return span;}));
    if(text.endsWith('\n'))(sized?field.lastChild:field).append(document.createElement('br'));fitField();paintSpans();
  };
  // Glyphs are painted by the canvas; spans only need matching widths.
  const paintSpans=()=>{for(const span of field.querySelectorAll('[data-range]')){const own={...rangeStyle(base,JSON.parse(span.dataset.range)),decoration:''};span.style.cssText=spanCss(own)+(sized?';'+spanSizeCss(own):'');}};
  const fitField=()=>{if(sized)Object.assign(field.style,{fontSize:'0',lineHeight:'0'});else if(base)Object.assign(field.style,{fontSize:base.font_size+'px',lineHeight:String(base.line_height)});};
  // Typing can leave words outside the spans, or remove the last larger word.
  const settle=()=>{const now=editableContent(field);if(isSized(now.ranges)===sized&&!(sized&&[...field.childNodes].some(n=>n.nodeType===3&&n.length)))return;readSelection();const at=selected;write(now);select(at);};
  const changed=()=>input(editableText(field));
  // Restyling rebuilds the field, which the browser's own undo cannot follow,
  // so typing and styling share one history here.
  const remember=(kind,state)=>{const now=performance.now();if(!last||last.kind!==kind||now-last.time>600||kind==='style'){undo.push(state);if(undo.length>200)undo.shift();}last={kind,time:now};redo=[];};
  const step=(from,to)=>{const state=from.pop();if(!state)return;to.push({...content(),selected});last=null;pending=null;base=state.typography;fill=state.fill;newFill=state.newFill;write({text:state.text,ranges:state.ranges});select(state.selected);changed();selectionChanged();};
  const restyle=(patch,[start,end])=>{const now=content(),next=styleText({typography:base,text_ranges:now.ranges,length:now.text.length,fill},patch,start,end);base=next.typography;if(next.fill)fill=newFill=next.fill;write({text:now.text,ranges:next.text_ranges});};
  // Color controls keep the focus: dragging in the picker applies many times,
  // which undo treats as one change.
  const apply=(patch,{focus=true}={})=>{
    const resume=()=>{if(focus){field.focus({preventScroll:true});select(selected);}selectionChanged();};
    if(selected[0]===selected[1]){pending={...pending,...patch};resume();return;}
    const at=[...selected];remember('fill' in patch?'fill':'style',{...content(),selected:at});restyle(patch,at);selected=at;changed();resume();
  };
  field.addEventListener('focus',()=>{const s=getSelection();if(!field.contains(s.anchorNode)||s.isCollapsed&&selected[0]!==selected[1])select(selected);});
  const toggle=name=>{const now=content(),[start,end]=selected,merged=pending&&start===end?{...base,...pending}:base;apply(toggleValue(merged,pending&&start===end?[]:now.ranges,now.text.length,name,start,end));};
  let before=null;
  field.addEventListener('beforeinput',event=>{
    if(event.inputType==='historyUndo'||event.inputType==='historyRedo'){event.preventDefault();if(event.inputType==='historyUndo')step(undo,redo);else step(redo,undo);return;}
    readSelection();before={...content(),selected:[...selected]};
  });
  document.addEventListener('selectionchange',()=>{if(!host.hidden&&!composing&&document.activeElement===field)readSelection();});
  field.addEventListener('input',event=>{
    if(before&&!event.isComposing){
      remember(event.inputType?.startsWith('delete')?'delete':'type',before);
      // A style chosen with nothing selected applies to the next typing.
      if(pending&&event.inputType?.startsWith('insert')){const patch=pending,start=before.selected[0];readSelection();const caret=selected[1];if(caret>start){restyle(patch,[start,caret]);select([caret,caret]);}}
      pending=null;before=null;
    }
    if(!event.isComposing)settle();
    changed();
  });
  field.addEventListener('compositionstart',()=>{composing=true;});
  field.addEventListener('compositionend',()=>{composing=false;if(before){remember('type',before);before=null;}settle();changed();});
  field.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(composing||event.isComposing||event.keyCode===229)return;
    const style=textStyleShortcut(event);
    if(style){event.preventDefault();readSelection();toggle(style);return;}
    if((event.metaKey||event.ctrlKey)&&!event.altKey&&event.key.toLowerCase()==='z'){event.preventDefault();if(event.shiftKey)step(redo,undo);else step(undo,redo);return;}
    if(event.key==='Escape'||event.key==='Enter'&&(event.metaKey||event.ctrlKey)){
      event.preventDefault();finish({focus:true});
    }else if((event.metaKey||event.ctrlKey)&&['+','=','-','0'].includes(event.key)){
      event.preventDefault();zoom(event.key);
    }else if(event.key==='Tab')finish({focus:false});
    else if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){
      event.preventDefault();if(finish({focus:true}))document.getElementById('save').click();
    }
  });
  // The canvas owns pan/zoom even while the caret has focus.
  host.addEventListener('wheel',event=>{
    event.preventDefault();canvas.dispatchEvent(new WheelEvent('wheel',{deltaX:event.deltaX,deltaY:event.deltaY,deltaMode:event.deltaMode,ctrlKey:event.ctrlKey,metaKey:event.metaKey,shiftKey:event.shiftKey,clientX:event.clientX,clientY:event.clientY}));
  },{passive:false});
  return {
    contains:target=>host.contains(target),
    value:()=>editableText(field),
    // What the document stores for the text being edited.
    styles(){const {ranges}=content();return {typography:base,text_ranges:ranges,...(newFill?{fill:newFill}:{})};},
    selection:()=>({...content(),start:selected[0],end:selected[1],pending}),
    apply,toggle,
    undo:()=>step(undo,redo),redo:()=>step(redo,undo),
    open(shape){base=shape.typography??textStyle(shape);fill=plainFill(shape);newFill=undefined;undo=[];redo=[];last=null;pending=null;before=null;selected=[0,0];write({text:shape.text,ranges:shape.text_ranges??[]});field.removeAttribute('aria-invalid');host.hidden=false;},
    focus(point,word=false){
      field.focus({preventScroll:true});
      const selection=window.getSelection(),range=document.createRange();
      range.selectNodeContents(field);
      if(point){
        const caret=document.caretRangeFromPoint?.(point.clientX,point.clientY);
        if(caret&&field.contains(caret.startContainer)){
          range.setStart(caret.startContainer,caret.startOffset);range.collapse(true);
          if(word&&caret.startContainer.nodeType===3){const [a,b]=textWordRange(caret.startContainer.nodeValue,caret.startOffset);range.setStart(caret.startContainer,a);range.setEnd(caret.startContainer,b);}
        }else range.collapse(false);
      }
      selection.removeAllRanges();selection.addRange(range);readSelection();
    },
    invalid(value){field.setAttribute('aria-invalid',String(value));},
    close(){host.hidden=true;field.textContent='';composing=false;},
    render(shape,{pan,zoom,layout}){
      if(host.hidden)return;
      const t=textStyle(shape),step=t.font_size*t.line_height;
      const offset=Math.max(0,shape.height-layout.height)*(t.vertical_align==='center'?.5:t.vertical_align==='bottom'?1:0);
      Object.assign(host.style,{transform:`translate(${pan.x+shape.x*zoom}px,${pan.y+shape.y*zoom}px) scale(${zoom}) rotate(${-(shape.rotation??0)}deg)${shape.flip?` translate(${flipScale(shape)[0]<0?shape.width:0}px,${flipScale(shape)[1]<0?shape.height:0}px) scale(${flipScale(shape).join(',')})`:''}`});
      // The real scene paints the glyphs, preserving gradients, strokes,
      // opacity, effects and clipping. This surface supplies caret/selection.
      Object.assign(field.style,{font:fontCss(t),letterSpacing:letterSpacing(t)+'px',textTransform:textTransform(t),lineHeight:String(t.line_height),textAlign:t.align,
        width:`${Math.max(1,shape.width)}px`,minHeight:`${Math.max(step,shape.height-offset)}px`,marginTop:`${offset}px`,
        whiteSpace:t.wrap?'pre-wrap':'pre',overflowWrap:t.wrap?'anywhere':'normal'});
      fitField();
    },
  };
}
