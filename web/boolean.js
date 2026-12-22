// A Boolean layer is a group whose children combine into one derived outline.
export const booleanOperations=[['union','Union','U'],['subtract','Subtract','S'],['intersect','Intersect','I'],['exclude','Exclude','E']];
/** Groups paint nothing themselves, except Boolean groups with a result. */
export const paintsNothing=s=>s.kind==='group'&&!(s.boolean&&s.points?.length);
export const canCombine=shapes=>shapes.length>0&&shapes.every(s=>!['text','frame'].includes(s.kind));
/** Figma's shortcuts. Option changes the typed character on a Mac, so match the physical key. */
export function booleanShortcut(event){
 if(!event.altKey||!event.shiftKey||event.metaKey||event.ctrlKey)return null;
 if(event.code==='KeyF')return 'flatten';
 return booleanOperations.find(([, ,key])=>event.code==='Key'+key)?.[0]??null;
}
