import {appearance,radii} from './appearance.js';
import {fromPoints} from './vectors.js';

export function rectangleToVector(shape){
 if(shape.kind!=='rectangle')throw new Error('Select a rectangle');
 const [tl,tr,br,bl]=radii(shape),x=shape.x,y=shape.y,r=x+shape.width,b=y+shape.height,k=4*(Math.sqrt(2)-1)/3;
 const points=[];
 const corner=(radius,start,end,c1,c2)=>{if(!radius){points.push({x:start[0],y:start[1]});return;}points.push({x:start[0],y:start[1],out:{x:c1[0],y:c1[1]}});points.push({x:end[0],y:end[1],in:{x:c2[0],y:c2[1]}});};
 corner(tr,[r-tr,y],[r,y+tr],[r-tr+k*tr,y],[r,y+tr-k*tr]);
 corner(br,[r,b-br],[r-br,b],[r,b-br+k*br],[r-br+k*br,b]);
 corner(bl,[x+bl,b],[x,b-bl],[x+bl-k*bl,b],[x,b-bl+k*bl]);
 corner(tl,[x,y+tl],[x+tl,y],[x,y+tl-k*tl],[x+tl-k*tl,y]);
 const geometry=fromPoints('pen',points,true);
 return {...shape,kind:'pen',closed:true,points:geometry.points,handles:geometry.handles,appearance:{...appearance(shape),corner_radius:0,corner_radii:null}};
}
