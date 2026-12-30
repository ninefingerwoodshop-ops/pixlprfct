import {textStyle} from './typography.js';
export function scaleShapes(shapes,origin,factor) {
  if(!Number.isFinite(factor)||factor<=0) throw new Error('Scale must be positive');
  return shapes.map(s=>{
    const scaled={...s,x:origin.x+(s.x-origin.x)*factor,y:origin.y+(s.y-origin.y)*factor,width:s.width*factor,height:s.height*factor};
    if(s.points?.length||s.appearance?.stroke_enabled) scaled.stroke_width=(s.stroke_width??2)*factor;
    if(s.appearance)scaled.appearance={...s.appearance,corner_radius:s.appearance.corner_radius*factor};
    if(s.appearance?.layer_blur!=null)scaled.appearance.layer_blur=s.appearance.layer_blur*factor;
    if(s.appearance?.backdrop_blur!=null)scaled.appearance.backdrop_blur=Math.min(200,s.appearance.backdrop_blur*factor);
    if(s.appearance?.shadows)scaled.appearance.shadows=s.appearance.shadows.map(shadow=>({...shadow,x:shadow.x*factor,y:shadow.y*factor,blur:shadow.blur*factor,spread:(shadow.spread??0)*factor}));
    if(s.appearance?.corner_radii)scaled.appearance.corner_radii=s.appearance.corner_radii.map(v=>v*factor);
    if(s.appearance?.stroke_dash)scaled.appearance.stroke_dash=s.appearance.stroke_dash.map(v=>v*factor);
    if(s.appearance?.stroke_dash_offset!=null)scaled.appearance.stroke_dash_offset=s.appearance.stroke_dash_offset*factor;
    if(s.auto_layout){scaled.auto_layout={...s.auto_layout};for(const key of ['gap','padding_top','padding_right','padding_bottom','padding_left'])scaled.auto_layout[key]*=factor;}
    if(s.auto_layout?.cross_gap!=null)scaled.auto_layout.cross_gap*=factor;
    if(s.auto_layout?.grid){const g=s.auto_layout.grid,track=t=>({...t,value:t.mode==='fixed'||t.mode==='minmax'&&t.max_unit==='px'?t.value*factor:t.value,...(t.min!=null?{min:t.mode!=='minmax'||!t.min_unit||t.min_unit==='px'?t.min*factor:t.min}:{}),...(t.max!=null?{max:t.max*factor}:{})});scaled.auto_layout.grid={...g,columns:g.columns.map(track),rows:(g.rows??[]).map(track),auto_rows:track(g.auto_rows??{mode:'fr',value:1}),...(g.auto_columns?{auto_columns:track(g.auto_columns)}:{}),auto_column_pattern:(g.auto_column_pattern??[]).map(track),auto_row_pattern:(g.auto_row_pattern??[]).map(track)};if(g.column_gap_unit&&g.column_gap_unit!=='px')scaled.auto_layout.gap=s.auto_layout.gap;if(g.row_gap_unit&&g.row_gap_unit!=='px')scaled.auto_layout.cross_gap=s.auto_layout.cross_gap;}

    if(s.layout_grids)scaled.layout_grids=s.layout_grids.map(g=>({...g,size:g.size*factor,gutter:g.gutter*factor,margin:g.margin*factor}));
    if(s.layout_item){scaled.layout_item={...s.layout_item};for(const key of ['min_width','max_width','min_height','max_height'])if(s.layout_item[key]!=null)scaled.layout_item[key]*=factor;}
    if(s.kind==='text') scaled.typography={...textStyle(s),font_size:textStyle(s).font_size*factor};
    if(s.text_ranges?.some(r=>r.font_size!=null))scaled.text_ranges=s.text_ranges.map(r=>r.font_size==null?r:{...r,font_size:r.font_size*factor});
    return scaled;
  });
}
