import {editorDOM} from './editor-dom.js';
import {appearance} from './appearance.js';
import {rectangleToVector} from './rectangle-actions.js';

export function installRectangleInspector({current,change,transform}){
 const $=id=>editorDOM.getElementById(id),make=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
 const button=(label,path,action)=>{const b=make('button','inspector-icon');b.type='button';b.title=label;b.setAttribute('aria-label',label.replace(/ \(.*\)$/,''));b.innerHTML=`<svg class="app-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2">${path}</svg>`;b.onclick=action;return b;};
 const position=$('x').closest('section'),transforms=make('div','rectangle-transforms');transforms.append(make('div','inspector-field-caption','Rotation and flip'));const tools=make('div','rectangle-transform-tools');transforms.append(tools);position.append(transforms);
 for(const [action,label,path] of [['rotate-right','Rotate 90° right','<path d="M13 6a5 5 0 1 0 0 5M13 2v4H9"/>'],['flip-horizontal','Flip horizontal (Shift H)','<path d="M8 1v14M5 4 1 8l4 4ZM11 4l4 4-4 4Z"/>'],['flip-vertical','Flip vertical (Shift V)','<path d="M1 8h14M4 5l4-4 4 4ZM4 11l4 4 4-4Z"/>']])tools.append(button(label,path,()=>transform(action)));
 const multiple=tools.cloneNode(true);multiple.classList.add('multi-transform-tools');for(const [i,b] of [...multiple.children].entries())b.onclick=()=>tools.children[i].onclick();editorDOM.querySelector('#multi-properties .align-tools').after(multiple);
 const edit=button('Edit object','<path d="M3 3h10v10H3Z"/><path d="M1 1h4v4H1ZM11 1h4v4h-4ZM1 11h4v4H1ZM11 11h4v4h-4Z" fill="white"/>',()=>{const s=current();if(!s)return;change(rectangleToVector(s));$('edit-path').click();});editorDOM.querySelector('.inspector-selection').append(edit);
 const dimensions=$('dimensions-section').querySelector('.property-grid');dimensions.classList.add('dimensions-with-lock');dimensions.append($('aspect-ratio-lock'));
 const blend=$('appearance-section').querySelector('.blend-mode-select'),menu=make('div','blend-popover');blend.dataset.triggerIcon='blend-mode';blend.dataset.menuWidth='144';blend.dataset.menuHeight='560';menu.append(blend);$('appearance-section').append(menu);
 const opacity=$('opacity').closest('label');opacity.firstChild.textContent='Opacity';
 const variables=editorDOM.querySelector('.inspector-variable-details');$('inspector-layer-actions').append(variables);
 return shape=>{const rectangle=shape?.kind==='rectangle';transforms.hidden=!shape;edit.hidden=!rectangle;menu.title='Blend mode: '+(appearance(shape??{}).blend_mode??'pass-through');};
}
