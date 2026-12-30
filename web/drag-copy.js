// While Alt-dragging, the originals stay on the canvas under temporary IDs and
// the selection outline follows the copy.
const OFFSET=2**30;
export function dragScene(page,scene,moving){
 const moved=new Set(moving.map(s=>s.id)),result=[];
 for(const [i,s] of scene.entries()){
  const original=moved.has(s.id)&&page[i];
  if(original)result.push({...original,id:original.id+OFFSET,parent_id:moved.has(original.parent_id)?original.parent_id+OFFSET:original.parent_id});
  result.push(s);
 }
 return result;
}
