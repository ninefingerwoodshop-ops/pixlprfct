//! Flip and quarter-turn rotation for a whole selection, and moving a copy of it.
//!
//! A flip is stored as mirrored geometry: points, corners, gradients and child
//! positions. Only pictures and glyphs can't be mirrored that way, so `flip`
//! records it for the renderers.
use crate::*;
use std::collections::{HashMap, HashSet};

pub(crate) fn validate(shape: &Shape) -> Result<(), String> {
    if ["", "horizontal", "vertical", "both"].contains(&shape.flip.as_str()) {
        Ok(())
    } else {
        Err("Invalid flip".into())
    }
}

fn normalized_angle(angle: f64) -> f64 {
    let turned = (angle + 180.0).rem_euclid(360.0) - 180.0;
    if turned.abs() < 1e-9 {
        0.0
    } else {
        turned
    }
}

impl Shape {
    /// A point in this layer's own frame, in the space its parent uses.
    fn rotate_point(&self, x: f64, y: f64) -> (f64, f64) {
        let (sin, cos) = self.rotation.to_radians().sin_cos();
        let (dx, dy) = (x - self.x, y - self.y);
        (self.x + dx * cos + dy * sin, self.y - dx * sin + dy * cos)
    }
    fn center(&self) -> (f64, f64) {
        self.rotate_point(self.x + self.width / 2.0, self.y + self.height / 2.0)
    }
    /// Turns to `rotation` and moves so the middle of the layer is at `center`.
    fn pose(&mut self, center: (f64, f64), rotation: f64) {
        self.rotation = normalized_angle(rotation);
        let (x, y) = self.center();
        self.x += center.0 - x;
        self.y += center.1 - y;
    }
}

fn mirror_gradient(gradient: &mut Gradient, horizontal: bool) {
    let axis = usize::from(!horizontal);
    gradient.start[axis] = 1.0 - gradient.start[axis];
    gradient.end[axis] = 1.0 - gradient.end[axis];
    if gradient.kind == "radial" || gradient.radial_transform.is_some() {
        let m = gradient
            .radial_transform
            .get_or_insert([1.0, 0.0, 0.0, 1.0]);
        m[axis] = -m[axis];
        m[axis + 2] = -m[axis + 2];
    }
    if gradient.kind == "angular" {
        // The sweep now runs the other way round.
        gradient.stops.reverse();
        for stop in &mut gradient.stops {
            stop.position = 1.0 - stop.position;
        }
    }
}

fn mirror_paint(paint: &mut Paint, horizontal: bool) {
    if let Some(g) = &mut paint.gradient {
        mirror_gradient(g, horizontal);
    }
}

/// Whether part of a layer's own paint is a picture rather than geometry.
fn has_picture(s: &Shape) -> bool {
    let textured = |stack: &Option<Vec<Paint>>| {
        stack
            .iter()
            .flatten()
            .any(|p| p.media.is_some() || p.pattern.is_some() || p.shader.is_some())
    };
    s.kind == "text"
        || s.kind == "image"
        || s.appearance
            .as_ref()
            .is_some_and(|a| textured(&a.fills) || textured(&a.strokes))
}

/// Mirrors a layer inside its own box.
fn mirror_content(s: &mut Shape, horizontal: bool) {
    if has_picture(s) {
        let (h, v) = (
            ["horizontal", "both"].contains(&s.flip.as_str()) != horizontal,
            ["vertical", "both"].contains(&s.flip.as_str()) == horizontal,
        );
        s.flip = match (h, v) {
            (true, true) => "both",
            (true, false) => "horizontal",
            (false, true) => "vertical",
            _ => "",
        }
        .into();
    }
    // Text is painted through one mirror, together with its gradient and path.
    if s.kind == "text" {
        return;
    }
    let axis = usize::from(!horizontal);
    for p in s
        .points
        .iter_mut()
        .chain(s.handles.iter_mut().flatten())
        .chain(
            s.subpaths
                .iter_mut()
                .flat_map(|o| o.points.iter_mut().chain(o.handles.iter_mut().flatten())),
        )
    {
        p[axis] = 1.0 - p[axis];
    }
    if let Some(w) = &mut s.border_widths {
        if horizontal {
            w.swap(1, 3);
        } else {
            w.swap(0, 2);
        }
    }
    if let Some(a) = &mut s.appearance {
        if let Some(r) = &mut a.corner_radii {
            *r = if horizontal {
                [r[1], r[0], r[3], r[2]]
            } else {
                [r[3], r[2], r[1], r[0]]
            };
        }
        for g in [&mut a.gradient, &mut a.stroke_gradient]
            .into_iter()
            .flatten()
        {
            mirror_gradient(g, horizontal);
        }
        for paint in [&mut a.fills, &mut a.strokes]
            .into_iter()
            .flatten()
            .flatten()
        {
            mirror_paint(paint, horizontal);
        }
    }
    if let Some(l) = &mut s.auto_layout {
        let swap = |v: &mut String| {
            *v = match v.as_str() {
                "start" => "end",
                "end" => "start",
                other => other,
            }
            .into()
        };
        if horizontal {
            std::mem::swap(&mut l.padding_left, &mut l.padding_right);
        } else {
            std::mem::swap(&mut l.padding_top, &mut l.padding_bottom);
        }
        if horizontal == (l.direction == "horizontal") {
            swap(&mut l.justify);
        } else {
            swap(&mut l.align);
        }
    }
}

fn swap_side(constraint: &mut Constraint) {
    *constraint = match constraint {
        Constraint::Min => Constraint::Max,
        Constraint::Max => Constraint::Min,
        _ => return,
    };
}

struct Mirror {
    horizontal: bool,
    children: HashMap<u32, Vec<usize>>,
}

impl Mirror {
    /// Mirrors a layer and everything in it, putting its middle at `center`.
    fn apply(&self, shapes: &mut [Shape], index: usize, center: (f64, f64), rotation: f64) {
        let old = shapes[index].clone();
        mirror_content(&mut shapes[index], self.horizontal);
        shapes[index].pose(center, rotation);
        let s = &shapes[index];
        let (dx, dy) = (s.x - old.x, s.y - old.y);
        let Some(children) = self.children.get(&old.id) else {
            return;
        };
        for &c in children {
            let (x, y) = shapes[c].center();
            let to = if self.horizontal {
                (2.0 * old.x + old.width - x + dx, y + dy)
            } else {
                (x + dx, 2.0 * old.y + old.height - y + dy)
            };
            let turned = -shapes[c].rotation;
            self.apply(shapes, c, to, turned);
            if old.kind == "frame" {
                let side = &mut shapes[c].constraints;
                swap_side(if self.horizontal {
                    &mut side.horizontal
                } else {
                    &mut side.vertical
                });
            }
            let margin = &mut shapes[c].layout_item.margin;
            if self.horizontal {
                margin.swap(1, 3);
            } else {
                margin.swap(0, 2);
            }
        }
        // Layers in a flow are placed by their order. Reversing both that and
        // the stacking keeps every layer painted over the same ones.
        let flows_along = old
            .auto_layout
            .as_ref()
            .is_some_and(|l| self.horizontal == (l.direction == "horizontal"));
        if flows_along && children.len() > 1 {
            for i in 0..children.len() / 2 {
                shapes.swap(children[i], children[children.len() - 1 - i]);
            }
            if let Some(l) = &mut shapes[index].auto_layout {
                l.canvas_stacking = if l.canvas_stacking == "first" {
                    "last"
                } else {
                    "first"
                }
                .into();
            }
        }
    }
}

/// Layers whose contents are positioned by something a mirror can't reverse.
fn flippable(shapes: &[Shape], s: &Shape) -> Result<(), String> {
    let mut children = shapes.iter().filter(|c| c.parent_id == s.id).peekable();
    if s.control.is_some() {
        return Err("Form controls can't be flipped".into());
    }
    if children.peek().is_some()
        && matches!(s.component, Some(components::Component::Instance { .. }))
    {
        return Err("Detach the instance before flipping it".into());
    }
    if let Some(l) = &s.auto_layout {
        if l.direction == "grid" || l.wrap {
            return Err(
                "Grid and wrapping layouts can't be flipped; remove the layout first".into(),
            );
        }
        if children.clone().any(|c| !c.mask.is_empty()) {
            return Err("Remove the mask from this layout before flipping it".into());
        }
    }
    children.try_for_each(|c| flippable(shapes, c))
}

fn ancestors(shapes: &[Shape], id: u32) -> Vec<Shape> {
    let find = |id: u32| shapes.iter().find(|s| s.id == id);
    let mut chain = vec![];
    let mut parent = find(id).map_or(0, |s| s.parent_id);
    while let Some(p) = find(parent) {
        chain.push(p.clone());
        parent = p.parent_id;
    }
    chain
}

/// A selected layer, with its middle and angle measured on the page.
struct Root {
    id: u32,
    parents: Vec<Shape>,
    center: (f64, f64),
    turn: f64,
}

impl Root {
    fn local(&self, (x, y): (f64, f64)) -> (f64, f64) {
        self.parents
            .iter()
            .rev()
            .fold((x, y), |(x, y), p| p.unrotate_point(x, y))
    }
}

impl Editor {
    /// The selected roots and the middle of the box around all of them.
    fn transform_roots(&self, json: &str) -> Result<(Vec<Root>, (f64, f64)), String> {
        let shapes = &self.document.shapes;
        let ids = groups::roots(shapes, &self.selection_ids(json)?);
        if ids.is_empty() {
            return Err("Select a layer".into());
        }
        groups::unlocked(shapes, &ids)?;
        let mut found = vec![];
        let mut edges = [
            f64::INFINITY,
            f64::INFINITY,
            f64::NEG_INFINITY,
            f64::NEG_INFINITY,
        ];
        for id in ids {
            let s = shapes.iter().find(|s| s.id == id).unwrap();
            let parents = ancestors(shapes, id);
            let world = |p: (f64, f64)| {
                parents
                    .iter()
                    .fold(p, |(x, y), parent| parent.rotate_point(x, y))
            };
            for (x, y) in [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)] {
                let (x, y) = world(s.rotate_point(s.x + x * s.width, s.y + y * s.height));
                edges = [
                    edges[0].min(x),
                    edges[1].min(y),
                    edges[2].max(x),
                    edges[3].max(y),
                ];
            }
            found.push(Root {
                id,
                center: world(s.center()),
                turn: parents.iter().map(|p| p.rotation).sum(),
                parents,
            });
        }
        let middle = ((edges[0] + edges[2]) / 2.0, (edges[1] + edges[3]) / 2.0);
        Ok((found, middle))
    }
}

#[wasm_bindgen]
impl Editor {
    /// Mirrors the selection around its shared center.
    pub fn flip_many(&mut self, json: &str, axis: &str) -> Result<(), String> {
        let horizontal = match axis {
            "horizontal" => true,
            "vertical" => false,
            _ => return Err("Choose horizontal or vertical".into()),
        };
        let (roots, middle) = self.transform_roots(json)?;
        let mut document = self.document.clone();
        for root in roots {
            let shapes = &mut document.shapes;
            let index = shapes.iter().position(|s| s.id == root.id).unwrap();
            flippable(shapes, &shapes[index])?;
            // An earlier root may have reordered its layers.
            let mut children: HashMap<u32, Vec<usize>> = HashMap::new();
            for (i, s) in shapes.iter().enumerate() {
                children.entry(s.parent_id).or_default().push(i);
            }
            let before: HashMap<u32, Shape> = shapes.iter().map(|s| (s.id, s.clone())).collect();
            let (x, y) = root.center;
            let center = root.local(if horizontal {
                (2.0 * middle.0 - x, y)
            } else {
                (x, 2.0 * middle.1 - y)
            });
            let rotation = -shapes[index].rotation - 2.0 * root.turn;
            Mirror {
                horizontal,
                children,
            }
            .apply(shapes, index, center, rotation);
            for s in shapes.iter_mut() {
                let old = &before[&s.id];
                if old != s {
                    components::record_overrides(old, s)?;
                }
            }
        }
        self.commit(document)
    }

    /// Turns the selection around its shared center, counter-clockwise degrees.
    pub fn rotate_many(&mut self, json: &str, degrees: f64) -> Result<(), String> {
        if !degrees.is_finite() {
            return Err("Rotation must be finite".into());
        }
        let (roots, middle) = self.transform_roots(json)?;
        let mut turned = vec![];
        let (sin, cos) = degrees.to_radians().sin_cos();
        for root in roots {
            let mut s = self
                .document
                .shapes
                .iter()
                .find(|s| s.id == root.id)
                .unwrap()
                .clone();
            let (dx, dy) = (root.center.0 - middle.0, root.center.1 - middle.1);
            let center = root.local((
                middle.0 + dx * cos + dy * sin,
                middle.1 - dx * sin + dy * cos,
            ));
            let rotation = s.rotation + degrees;
            s.pose(center, rotation);
            s.layout_item.fill_width = false;
            s.layout_item.fill_height = false;
            turned.push(s);
        }
        self.update_many(&serde_json::to_string(&turned).unwrap())
    }

    /// Leaves the layers where they are and drops a copy at the given
    /// positions, in one undo step. Returns the IDs of the copies.
    pub fn duplicate_move(&mut self, json: &str, drop: &str) -> Result<String, String> {
        #[derive(Deserialize)]
        struct Drop {
            parent: Option<u32>,
            before: Option<u32>,
            cells: Option<Vec<[u32; 3]>>,
        }
        let moves: Vec<Shape> = serde_json::from_str(json).map_err(|e| e.to_string())?;
        let drop: Drop = serde_json::from_str(drop).map_err(|e| e.to_string())?;
        let ids: Vec<u32> = moves.iter().map(|s| s.id).collect();
        let roots = groups::roots(&self.document.shapes, &ids);
        if roots.len() != ids.len() {
            return Err("Move the outermost layers only".into());
        }
        let list = serde_json::to_string(&ids).unwrap();
        let mut staged = Editor {
            clipboard_origin: self.clipboard_origin.clone(),
            text_measurer: self.text_measurer.clone(),
            write_guard: self.write_guard.clone(),
            document: self.document.clone(),
            undo: vec![],
            redo: vec![],
            next_id: self.next_id,
            next_page_id: self.next_page_id,
            snapshot_cache: Default::default(),
        };
        let copied: HashSet<u32> = self
            .descendants(&self.selection_ids(&list)?)
            .into_iter()
            .collect();
        let created: Vec<u32> =
            serde_json::from_str(&staged.duplicate_many_offset(&list, 0.0, 0.0)?)
                .map_err(|e| e.to_string())?;
        let mapping: HashMap<u32, u32> = self
            .document
            .shapes
            .iter()
            .map(|s| s.id)
            .filter(|id| copied.contains(id))
            .zip(created)
            .collect();
        let mut placed = vec![];
        for target in &moves {
            let id = mapping[&target.id];
            let mut copy = staged
                .document
                .shapes
                .iter()
                .find(|s| s.id == id)
                .ok_or("The copy could not be made")?
                .clone();
            copy.x = target.x;
            copy.y = target.y;
            placed.push(copy);
        }
        let result: Vec<u32> = placed.iter().map(|s| s.id).collect();
        let result = serde_json::to_string(&result).unwrap();
        let shapes = serde_json::to_string(&placed).unwrap();
        match (drop.parent, drop.before, drop.cells) {
            (Some(parent), Some(before), _) => {
                staged.move_into_before(&result, parent, before)?;
            }
            (Some(parent), None, Some(cells)) => {
                let cells: Vec<[u32; 3]> = cells
                    .iter()
                    .filter_map(|c| Some([*mapping.get(&c[0])?, c[1], c[2]]))
                    .collect();
                staged.move_into_cells(&shapes, parent, &serde_json::to_string(&cells).unwrap())?;
            }
            (Some(parent), None, None) => staged.move_into(&shapes, parent)?,
            _ => staged.update_many(&shapes)?,
        }
        self.commit(staged.document)?;
        self.next_id = self.next_id.max(staged.next_id);
        Ok(result)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn insert(e: &mut Editor, shape: serde_json::Value) -> u32 {
        let mut base = serde_json::json!({"id":0,"kind":"rectangle","name":"Layer","x":0,"y":0,"width":100,"height":50,"fill":"#112233","text":"","hidden":false});
        base.as_object_mut()
            .unwrap()
            .extend(shape.as_object().unwrap().clone());
        e.insert(&base.to_string()).unwrap()
    }
    fn get(e: &Editor, id: u32) -> Shape {
        e.document
            .shapes
            .iter()
            .find(|s| s.id == id)
            .unwrap()
            .clone()
    }
    /// Where a layer's own corner (as fractions of its box) lands on the page.
    fn corner(e: &Editor, id: u32, fx: f64, fy: f64) -> (f64, f64) {
        let s = get(e, id);
        ancestors(&e.document.shapes, id).iter().fold(
            s.rotate_point(s.x + fx * s.width, s.y + fy * s.height),
            |(x, y), p| p.rotate_point(x, y),
        )
    }
    fn near(a: (f64, f64), b: (f64, f64)) {
        assert!(
            (a.0 - b.0).abs() < 1e-6 && (a.1 - b.1).abs() < 1e-6,
            "{a:?} {b:?}"
        );
    }
    #[test]
    fn flipping_a_selection_mirrors_nested_rotated_layers_on_the_page() {
        for axis in ["horizontal", "vertical"] {
            let horizontal = axis == "horizontal";
            let mut e = Editor::new();
            let frame = insert(
                &mut e,
                serde_json::json!({"kind":"frame","x":40,"y":60,"width":300,"height":200,"rotation":20}),
            );
            let child = insert(
                &mut e,
                serde_json::json!({"parent_id":frame,"x":70,"y":80,"rotation":35}),
            );
            let other = insert(&mut e, serde_json::json!({"x":500,"y":10}));
            let picks = [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0), (1.0, 1.0)];
            let measure = |e: &Editor| -> Vec<(f64, f64)> {
                [frame, child, other]
                    .iter()
                    .flat_map(|id| picks.map(|(x, y)| corner(e, *id, x, y)))
                    .collect()
            };
            let (before, saved) = (measure(&e), e.document.clone());
            // The child alone, inside its rotated frame, then the selection.
            for ids in [vec![child], vec![frame, other]] {
                let list = serde_json::to_string(&ids).unwrap();
                let (_, middle) = e.transform_roots(&list).unwrap();
                e.flip_many(&list, axis).unwrap();
                let ids: Vec<u32> = if ids.len() == 1 {
                    ids
                } else {
                    vec![frame, child, other]
                };
                for id in ids {
                    let row = [frame, child, other].iter().position(|i| *i == id).unwrap();
                    for (i, (x, y)) in picks.iter().enumerate() {
                        let (px, py) = before[row * 4 + i];
                        if horizontal {
                            near(corner(&e, id, 1.0 - x, *y), (2.0 * middle.0 - px, py));
                        } else {
                            near(corner(&e, id, *x, 1.0 - y), (px, 2.0 * middle.1 - py));
                        }
                    }
                }
                e.flip_many(&list, axis).unwrap();
                for (a, b) in measure(&e).into_iter().zip(&before) {
                    near(a, *b);
                }
                e.undo().unwrap();
                e.undo().unwrap();
                assert_eq!(e.document, saved);
            }
        }
    }
    #[test]
    fn pictures_and_text_record_the_flip_and_shapes_store_it() {
        let mut e = Editor::new();
        let text = insert(&mut e, serde_json::json!({"kind":"text","text":"Hi"}));
        let vector = insert(
            &mut e,
            serde_json::json!({"kind":"pen","points":[[0,0],[1,0.25],[0,1]],"closed":true}),
        );
        let list = |id: u32| format!("[{id}]");
        e.flip_many(&list(text), "horizontal").unwrap();
        assert_eq!(get(&e, text).flip, "horizontal");
        e.flip_many(&list(text), "vertical").unwrap();
        assert_eq!(get(&e, text).flip, "both");
        e.flip_many(&list(text), "horizontal").unwrap();
        assert_eq!(get(&e, text).flip, "vertical");
        e.flip_many(&list(text), "vertical").unwrap();
        assert_eq!(get(&e, text).flip, "");
        e.flip_many(&list(vector), "horizontal").unwrap();
        let s = get(&e, vector);
        assert_eq!(s.flip, "");
        assert_eq!(s.points, vec![[1.0, 0.0], [0.0, 0.25], [1.0, 1.0]]);
    }
    #[test]
    fn a_flipped_flow_keeps_its_layers_mirrored_after_layout() {
        let mut e = Editor::new();
        let frame = insert(
            &mut e,
            serde_json::json!({"kind":"frame","width":200,"height":100,"auto_layout":{"direction":"horizontal","gap":10,"padding_top":5,"padding_right":0,"padding_bottom":0,"padding_left":30,"align":"start","justify":"start","hug_width":false,"hug_height":false}}),
        );
        let a = insert(
            &mut e,
            serde_json::json!({"parent_id":frame,"width":20,"height":30}),
        );
        let b = insert(
            &mut e,
            serde_json::json!({"parent_id":frame,"width":50,"height":30}),
        );
        assert_eq!((get(&e, a).x, get(&e, b).x), (30.0, 60.0));
        e.flip_many(&format!("[{frame}]"), "horizontal").unwrap();
        assert_eq!((get(&e, a).x, get(&e, b).x), (150.0, 90.0));
        assert_eq!(get(&e, a).y, 5.0);
        e.flip_many(&format!("[{frame}]"), "vertical").unwrap();
        assert_eq!((get(&e, a).x, get(&e, a).y), (150.0, 65.0));
    }
    #[test]
    fn rotation_turns_the_selection_as_one() {
        // Measured in Figma: 100 x 50 at 0,0 and 60 x 60 at 200,0.
        let mut e = Editor::new();
        let a = insert(&mut e, serde_json::json!({}));
        let b = insert(&mut e, serde_json::json!({"x":200,"width":60,"height":60}));
        e.rotate_many(&format!("[{a},{b}]"), -90.0).unwrap();
        for (id, x, y) in [(a, 160.0, -100.0), (b, 160.0, 100.0)] {
            let s = get(&e, id);
            near((s.x, s.y), (x, y));
            assert_eq!(s.rotation, -90.0);
        }
        e.undo().unwrap();
        assert_eq!(get(&e, a).rotation, 0.0);
    }
    #[test]
    fn a_dragged_copy_is_one_undo_step_and_can_change_parent() {
        let mut e = Editor::new();
        let frame = insert(
            &mut e,
            serde_json::json!({"kind":"frame","x":500,"width":300,"height":300}),
        );
        let group = insert(&mut e, serde_json::json!({"kind":"frame"}));
        let child = insert(&mut e, serde_json::json!({"parent_id":group,"x":10}));
        let saved = e.document.clone();
        let mut moved = get(&e, group);
        moved.x = 520.0;
        moved.y = 20.0;
        let list = serde_json::to_string(&[moved]).unwrap();
        for parent in [None, Some(frame)] {
            let drop = serde_json::json!({ "parent": parent }).to_string();
            let ids: Vec<u32> =
                serde_json::from_str(&e.duplicate_move(&list, &drop).unwrap()).unwrap();
            let copy = get(&e, ids[0]);
            assert_eq!(
                (copy.x, copy.y, copy.parent_id),
                (520.0, 20.0, parent.unwrap_or(0))
            );
            assert!(e
                .document
                .shapes
                .iter()
                .any(|s| s.parent_id == copy.id && s.id != child && s.x == 530.0));
            assert_eq!(get(&e, group).x, 0.0);
            assert_eq!(e.document.shapes.len(), 5);
            e.undo().unwrap();
            assert_eq!(e.document, saved);
        }
    }
}
