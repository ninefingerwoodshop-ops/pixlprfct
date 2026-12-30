// Pictures and glyphs are mirrored when painted; all other geometry is stored
// already mirrored by the engine.
export const flipScale=s=>[['horizontal','both'].includes(s.flip)?-1:1,['vertical','both'].includes(s.flip)?-1:1];
export function flipMatrix(s){const [x,y]=flipScale(s);return [x,0,0,y,x<0?2*s.x+s.width:0,y<0?2*s.y+s.height:0];}
export const flipSvg=(s,content)=>s.flip?`<g transform="matrix(${flipMatrix(s).join(' ')})">${content}</g>`:content;
export function flipCanvas(ctx,s){if(s.flip)ctx.transform(...flipMatrix(s));}
