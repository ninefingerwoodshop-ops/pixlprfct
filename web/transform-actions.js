// Flip, quarter turns and Outline stroke, for one layer or a whole selection.
export const transformActions=[
 {id:'rotate-180',label:'Rotate 180°'},
 {id:'rotate-left',label:'Rotate 90° left'},
 {id:'rotate-right',label:'Rotate 90° right'},
 {id:'flip-horizontal',label:'Flip horizontal',shortcut:'Shift H'},
 {id:'flip-vertical',label:'Flip vertical',shortcut:'Shift V'}
];
const turns={'rotate-180':180,'rotate-left':90,'rotate-right':-90};
export function runTransform(editor,ids,id){
 if(id in turns)editor.rotate_many(ids,turns[id]);else editor.flip_many(ids,id.replace('flip-',''));
}
export function transformShortcut(event){
 if(event.metaKey||event.ctrlKey||event.altKey||!event.shiftKey)return null;
 return {KeyH:'flip-horizontal',KeyV:'flip-vertical'}[event.code]??null;
}
// Option changes the typed character on a Mac, so match the physical key.
export const outlineShortcut=event=>event.code==='KeyO'&&event.altKey&&!event.shiftKey&&(event.metaKey||event.ctrlKey);
const stroked=s=>s.appearance?!!s.appearance.stroke_enabled:!!s.points?.length;
/** Whether Outline stroke has something to work on, looking inside groups. */
export function canOutline(shapes,page){
 return shapes.some(s=>s.kind==='group'&&!s.boolean?canOutline(page.filter(c=>c.parent_id===s.id),page):!['text','frame'].includes(s.kind)&&!s.control&&!s.mask&&stroked(s));
}
