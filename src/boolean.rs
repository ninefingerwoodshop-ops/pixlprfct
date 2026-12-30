//! Boolean layers and Flatten. A Boolean layer is a group whose children stay
//! editable; its outline is derived from them whenever the group is measured.
use crate::*;
use kurbo::{Affine, BezPath, Cap, CubicBez, Join, ParamCurve, PathEl, PathSeg, Point, Rect};
use kurbo::{Shape as _, Stroke, StrokeOpts};
use linesweeper::{binary_op_with_eps, BinaryOp, FillRule};
use std::collections::HashMap;

const TOLERANCE: f64 = 0.01;
const OPERATIONS: [(&str, &str); 4] = [
    ("union", "Union"),
    ("subtract", "Subtract"),
    ("intersect", "Intersect"),
    ("exclude", "Exclude"),
];
const MAX_ANCHORS: usize = 65_536;

fn closed_path() -> bool {
    true
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Subpath {
    pub points: Vec<[f64; 2]>,
    #[serde(default)]
    pub handles: Vec<[[f64; 2]; 2]>,
    #[serde(default = "closed_path")]
    pub closed: bool,
}

impl Shape {
    pub(crate) fn clear_outline(&mut self) {
        self.points.clear();
        self.handles.clear();
        self.closed = false;
        self.subpaths.clear();
    }
    /// Every outline of a vector, starting with the one in `points`.
    pub(crate) fn outlines(&self) -> Vec<Subpath> {
        if self.points.is_empty() {
            return vec![];
        }
        let mut all = vec![Subpath {
            points: self.points.clone(),
            handles: self.handles.clone(),
            closed: self.closed,
        }];
        all.extend(self.subpaths.iter().cloned());
        all
    }
}

/// Derived outlines use their exact bounds, so handles may reach past them.
pub fn handle_range(shape: &Shape) -> std::ops::RangeInclusive<f64> {
    if shape.boolean.is_empty() && shape.subpaths.is_empty() {
        0.0..=1.0
    } else {
        -1000.0..=1000.0
    }
}

pub fn validate(shape: &Shape, by_id: &HashMap<u32, &Shape>) -> Result<(), String> {
    if !shape.boolean.is_empty()
        && (shape.kind != "group" || !OPERATIONS.iter().any(|(op, _)| *op == shape.boolean))
    {
        return Err("Invalid Boolean operation".into());
    }
    if !shape.subpaths.is_empty() {
        let range = handle_range(shape);
        let total: usize = shape.subpaths.iter().map(|s| s.points.len()).sum();
        if shape.points.is_empty()
            || total > MAX_ANCHORS
            || shape.subpaths.iter().any(|s| {
                s.points.len() < 2
                    || (!s.handles.is_empty() && s.handles.len() != s.points.len())
                    || s.points
                        .iter()
                        .flatten()
                        .any(|v| !v.is_finite() || !(0.0..=1.0).contains(v))
                    || s.handles
                        .iter()
                        .flatten()
                        .flatten()
                        .any(|v| !v.is_finite() || !range.contains(v))
            })
        {
            return Err("Invalid compound path".into());
        }
    }
    let mut parent = by_id.get(&shape.parent_id);
    while let Some(p) = parent {
        if !p.boolean.is_empty() {
            return combinable(shape);
        }
        parent = by_id.get(&p.parent_id);
    }
    Ok(())
}

fn combinable(shape: &Shape) -> Result<(), String> {
    match shape.kind.as_str() {
        "text" => Err("Text can't be combined yet; use shapes and vectors".into()),
        "frame" => Err("Frames and components can't be combined; use shapes and vectors".into()),
        _ if shape.component.is_some() && shape.parent_id == 0 => {
            Err("Detach the instance before combining it".into())
        }
        _ if !shape.points.is_empty()
            && !shape.closed
            && strokes(shape)
            && [false, true]
                .iter()
                .any(|end| path_join::endpoint(shape, *end) != "none") =>
        {
            Err("Set the line's start and end points to None before combining it".into())
        }
        _ => Ok(()),
    }
}

fn strokes(s: &Shape) -> bool {
    s.appearance
        .as_ref()
        .map_or(!s.points.is_empty(), |a| a.stroke_enabled)
}
fn fills(s: &Shape) -> bool {
    s.kind == "image"
        || s.appearance
            .as_ref()
            .map_or(s.points.is_empty() || s.closed, |a| a.fill_enabled)
}

/// A shape's own geometry, before its rotation.
fn geometry(s: &Shape) -> BezPath {
    let mut path = BezPath::new();
    if !s.points.is_empty() {
        let world = |p: [f64; 2]| Point::new(s.x + p[0] * s.width, s.y + p[1] * s.height);
        for outline in s.outlines() {
            let n = outline.points.len();
            path.move_to(world(outline.points[0]));
            for i in 1..n + usize::from(outline.closed) {
                let (a, b) = (i - 1, i % n);
                if outline.handles.is_empty() {
                    if b != 0 {
                        path.line_to(world(outline.points[b]));
                    }
                } else {
                    path.curve_to(
                        world(outline.handles[a][1]),
                        world(outline.handles[b][0]),
                        world(outline.points[b]),
                    );
                }
            }
            if outline.closed {
                path.close_path();
            }
        }
        return path;
    }
    const K: f64 = 0.552_284_749_830_793_6;
    if s.kind == "group" {
        return path;
    }
    let (x, y, right, bottom) = (s.x, s.y, s.x + s.width, s.y + s.height);
    let corners = if s.kind == "ellipse" {
        [(s.width / 2.0, s.height / 2.0); 4]
    } else {
        let r = s
            .appearance
            .as_ref()
            .map_or([0.0; 4], |a| a.corner_radii.unwrap_or([a.corner_radius; 4]));
        let scale = 1.0_f64
            .min(s.width / (r[0] + r[1]))
            .min(s.width / (r[3] + r[2]))
            .min(s.height / (r[0] + r[3]))
            .min(s.height / (r[1] + r[2]));
        r.map(|v| (v * scale, v * scale))
    };
    let [tl, tr, br, bl] = corners;
    let k = 1.0 - K;
    path.move_to((x + tl.0, y));
    if right - tr.0 > x + tl.0 + 1e-9 {
        path.line_to((right - tr.0, y));
    }
    if tr.0 > 0.0 {
        path.curve_to(
            (right - tr.0 * k, y),
            (right, y + tr.1 * k),
            (right, y + tr.1),
        );
    }
    if bottom - br.1 > y + tr.1 + 1e-9 {
        path.line_to((right, bottom - br.1));
    }
    if br.0 > 0.0 {
        path.curve_to(
            (right, bottom - br.1 * k),
            (right - br.0 * k, bottom),
            (right - br.0, bottom),
        );
    }
    if right - br.0 > x + bl.0 + 1e-9 {
        path.line_to((x + bl.0, bottom));
    }
    if bl.0 > 0.0 {
        path.curve_to(
            (x + bl.0 * k, bottom),
            (x, bottom - bl.1 * k),
            (x, bottom - bl.1),
        );
    }
    if bottom - bl.1 > y + tl.1 + 1e-9 {
        path.line_to((x, y + tl.1));
    }
    if tl.0 > 0.0 {
        path.curve_to((x, y + tl.1 * k), (x + tl.0 * k, y), (x + tl.0, y));
    }
    path.close_path();
    path
}

/// Whether a point, already in the layer's own frame, is inside its outline.
pub fn covers(s: &Shape, x: f64, y: f64) -> bool {
    geometry(s).winding(Point::new(x, y)) != 0
}

fn close_all(path: &BezPath) -> BezPath {
    let mut result = BezPath::new();
    let mut open = false;
    for el in path.iter() {
        if matches!(el, PathEl::MoveTo(_)) && open {
            result.close_path();
        }
        open = !matches!(el, PathEl::ClosePath);
        result.push(el);
    }
    if open {
        result.close_path();
    }
    result
}

/// The area a shape's stroke covers, before its rotation.
fn stroke_area(s: &Shape) -> Result<BezPath, String> {
    let path = geometry(s);
    let filled = close_all(&path);
    let Some(a) = &s.appearance else {
        let line = kurbo::stroke(
            path,
            &Stroke::new(s.stroke_width),
            &StrokeOpts::default(),
            TOLERANCE,
        );
        return simplify(&line);
    };
    if let Some([top, right, bottom, left]) = s.border_widths {
        let inner = Rect::new(
            s.x + left,
            s.y + top,
            (s.x + s.width - right).max(s.x + left),
            (s.y + s.height - bottom).max(s.y + top),
        );
        return combine(&filled, &inner.to_path(TOLERANCE), BinaryOp::Difference);
    }
    let alignment = if !s.points.is_empty() && !s.closed {
        "center"
    } else {
        a.stroke_alignment.as_str()
    };
    let width = s.stroke_width * if alignment == "center" { 1.0 } else { 2.0 };
    let mut style = Stroke::new(width)
        .with_caps(match a.stroke_cap.as_str() {
            "butt" => Cap::Butt,
            "square" => Cap::Square,
            _ => Cap::Round,
        })
        .with_join(match a.stroke_join.as_str() {
            "miter" => Join::Miter,
            "bevel" => Join::Bevel,
            _ => Join::Round,
        })
        .with_miter_limit(a.stroke_miter_limit);
    if a.stroke_dash.iter().sum::<f64>() > 0.0 {
        style = style.with_dashes(a.stroke_dash_offset, a.stroke_dash.clone());
    }
    let tips = stroke_tips::tips(s);
    for tip in &tips {
        if tip.end {
            style.end_cap = Cap::Butt;
        } else {
            style.start_cap = Cap::Butt;
        }
    }
    let line = kurbo::stroke(path, &style, &StrokeOpts::default(), TOLERANCE);
    let mut line = match alignment {
        "inside" => combine(&line, &filled, BinaryOp::Intersection)?,
        "outside" => combine(&line, &filled, BinaryOp::Difference)?,
        _ => simplify(&line)?,
    };
    // Cut every pointed end free of the line before adding any end mark.
    let w = s.stroke_width;
    let outline = |tip: &stroke_tips::Tip, points: &[[f64; 2]], closed: bool| {
        let ([ox, oy], [ux, uy]) = (tip.origin, tip.direction);
        let mut path = BezPath::new();
        for (i, [x, y]) in points.iter().enumerate() {
            let at = Point::new(ox + x * ux - y * uy, oy + x * uy + y * ux);
            if i == 0 {
                path.move_to(at);
            } else {
                path.line_to(at);
            }
        }
        if closed {
            path.close_path();
        }
        path
    };
    for tip in &tips {
        if ["triangle", "diamond"].contains(&tip.kind.as_str()) {
            let square = outline(tip, &[[-w, -w], [w, -w], [w, w], [-w, w]], true);
            line = combine(&line, &square, BinaryOp::Difference)?;
        }
    }
    for tip in &tips {
        let mark = if tip.kind == "circle" {
            kurbo::Circle::new((tip.origin[0], tip.origin[1]), 2.0 * w).to_path(TOLERANCE)
        } else if tip.closed {
            outline(tip, &tip.points, true)
        } else {
            let mut solid = style.clone();
            solid.dash_pattern.clear();
            solid.start_cap = Cap::Round;
            solid.end_cap = Cap::Round;
            if a.stroke_cap == "butt" || a.stroke_cap == "square" {
                let cap = if a.stroke_cap == "butt" {
                    Cap::Butt
                } else {
                    Cap::Square
                };
                solid.start_cap = cap;
                solid.end_cap = cap;
            }
            kurbo::stroke(
                outline(tip, &tip.points, false),
                &solid,
                &StrokeOpts::default(),
                TOLERANCE,
            )
        };
        line = combine(&line, &mark, BinaryOp::Union)?;
    }
    Ok(line)
}

/// The painted area of one shape, including its stroke, before its rotation.
fn painted(s: &Shape) -> Result<BezPath, String> {
    let filled = close_all(&geometry(s));
    if !strokes(s) {
        return Ok(filled);
    }
    if !fills(s) {
        return stroke_area(s);
    }
    // These strokes never reach past the fill.
    let covered = s.border_widths.is_some()
        || s.appearance
            .as_ref()
            .is_some_and(|a| a.stroke_alignment == "inside" && (s.points.is_empty() || s.closed));
    if covered {
        return Ok(filled);
    }
    combine(&filled, &stroke_area(s)?, BinaryOp::Union)
}

/// A visible layer's area in its parent's coordinates.
fn area(shapes: &[Shape], s: &Shape) -> Result<BezPath, String> {
    let path = if s.kind == "group" && s.boolean.is_empty() {
        let mut all = BezPath::new();
        for child in shapes.iter().filter(|c| c.parent_id == s.id && !c.hidden) {
            all = combine(&all, &area(shapes, child)?, BinaryOp::Union)?;
        }
        all
    } else {
        painted(s)?
    };
    // Layer angles are counter-clockwise around the layer's own origin.
    Ok(Affine::rotate_about(-s.rotation.to_radians(), Point::new(s.x, s.y)) * path)
}

fn simplify(path: &BezPath) -> Result<BezPath, String> {
    combine(path, &BezPath::new(), BinaryOp::Union)
}

fn combine(a: &BezPath, b: &BezPath, op: BinaryOp) -> Result<BezPath, String> {
    if a.elements().is_empty() || b.elements().is_empty() {
        match op {
            BinaryOp::Intersection => return Ok(BezPath::new()),
            BinaryOp::Difference if a.elements().is_empty() => return Ok(BezPath::new()),
            _ if a.elements().is_empty() && b.elements().is_empty() => return Ok(BezPath::new()),
            _ => {}
        }
    }
    let result = binary_op_with_eps(a, b, FillRule::NonZero, op, 1e-5)
        .map_err(|_| "These shapes could not be combined".to_string())?;
    let mut path = BezPath::new();
    for contour in result.contours() {
        // Edges that nearly coincide leave slivers far thinner than a pixel.
        let size = contour.path.area().abs();
        if size < 1e-3 || size / contour.path.perimeter(0.1).max(1e-9) < 2e-3 {
            continue;
        }
        path.extend(tidy(&contour.path).iter());
    }
    Ok(path)
}

fn cubic(segment: PathSeg) -> CubicBez {
    segment.to_cubic()
}
fn straight(c: &CubicBez) -> bool {
    let chord = c.p3 - c.p0;
    let length = chord.hypot();
    length < 1e-9
        || [c.p1, c.p2]
            .iter()
            .all(|p| ((*p - c.p0).cross(chord) / length).abs() < 1e-4)
}
fn line(a: Point, b: Point) -> CubicBez {
    CubicBez::new(a, a, b, b)
}
/// Rejoins two pieces that were one segment before the operation split it.
fn rejoin(a: &CubicBez, b: &CubicBez) -> Option<CubicBez> {
    if straight(a) && straight(b) {
        let merged = line(a.p0, b.p3);
        let (u, v) = (a.p3 - a.p0, b.p3 - b.p0);
        let chord = b.p3 - a.p0;
        return (u.dot(v) > 0.0 && (u.cross(chord) / chord.hypot().max(1e-9)).abs() < 1e-3)
            .then_some(merged);
    }
    if straight(a) || straight(b) {
        return None;
    }
    let (left, right) = ((a.p3 - a.p2).hypot(), (b.p1 - b.p0).hypot());
    if left + right < 1e-9 {
        return None;
    }
    let t = left / (left + right);
    if !(0.001..=0.999).contains(&t) {
        return None;
    }
    let merged = CubicBez::new(
        a.p0,
        a.p0 + (a.p1 - a.p0) / t,
        b.p3 + (b.p2 - b.p3) / (1.0 - t),
        b.p3,
    );
    let near = |c: CubicBez, d: &CubicBez| {
        (1..8).all(|i| {
            let u = f64::from(i) / 8.0;
            (c.eval(u) - d.eval(u)).hypot() < TOLERANCE
        })
    };
    (near(merged.subsegment(0.0..t), a) && near(merged.subsegment(t..1.0), b)).then_some(merged)
}
/// Removes the extra anchors an operation adds, so results stay easy to edit.
fn tidy(path: &BezPath) -> BezPath {
    let mut parts: Vec<CubicBez> = vec![];
    for segment in path.segments().map(cubic) {
        if (segment.p3 - segment.p0).hypot() < 1e-4 && segment.perimeter(0.01) < 1e-3 {
            continue;
        }
        let mut segment = segment;
        if let Some(last) = parts.last() {
            segment.p1 += last.p3 - segment.p0;
            segment.p0 = last.p3;
            if let Some(merged) = rejoin(last, &segment) {
                *parts.last_mut().unwrap() = merged;
                continue;
            }
        }
        parts.push(segment);
    }
    if parts.len() > 2 {
        if let Some(merged) = rejoin(&parts[parts.len() - 1], &parts[0]) {
            parts[0] = merged;
            parts.pop();
        }
    }
    let mut result = BezPath::new();
    if parts.len() < 2 {
        return result;
    }
    let end = parts[0].p0;
    parts.last_mut().unwrap().p3 = end;
    result.move_to(end);
    for c in &parts {
        if straight(c) {
            result.line_to(c.p3);
        } else {
            result.curve_to(c.p1, c.p2, c.p3);
        }
    }
    result.close_path();
    result
}

/// Bounds and normalized outlines of a combined path.
fn normalized(path: &BezPath) -> Option<(Rect, Vec<Subpath>)> {
    let mut contours: Vec<Vec<CubicBez>> = vec![];
    for el in path.iter() {
        if matches!(el, PathEl::MoveTo(_)) {
            contours.push(vec![]);
        }
    }
    let mut index = 0;
    let mut current = BezPath::new();
    let mut flush = |current: &mut BezPath| {
        if !current.elements().is_empty() {
            contours[index] = current
                .segments()
                .map(cubic)
                .filter(|c| (c.p3 - c.p0).hypot() > 1e-9 || !straight(c))
                .collect();
            index += 1;
            *current = BezPath::new();
        }
    };
    for el in path.iter() {
        if matches!(el, PathEl::MoveTo(_)) {
            flush(&mut current);
        }
        current.push(el);
    }
    flush(&mut current);
    contours.retain(|c| c.len() >= 2);
    let bounds = contours
        .iter()
        .flatten()
        .map(|c| c.bounding_box())
        .reduce(|a, b| a.union(b))?;
    let (w, h) = (bounds.width().max(1.0), bounds.height().max(1.0));
    let raw = |p: Point| [(p.x - bounds.x0) / w, (p.y - bounds.y0) / h];
    let point = |p: Point| raw(p).map(|v| v.clamp(0.0, 1.0));
    let handle = |p: Point| raw(p).map(|v| v.clamp(-1000.0, 1000.0));
    let outlines = contours
        .iter()
        .map(|parts| {
            let n = parts.len();
            let curved = parts.iter().any(|c| !straight(c));
            Subpath {
                points: parts.iter().map(|c| point(c.p0)).collect(),
                handles: if curved {
                    (0..n)
                        .map(|i| {
                            let (before, after) = (&parts[(i + n - 1) % n], &parts[i]);
                            let anchor = point(after.p0);
                            [
                                if straight(before) {
                                    anchor
                                } else {
                                    handle(before.p2)
                                },
                                if straight(after) {
                                    anchor
                                } else {
                                    handle(after.p1)
                                },
                            ]
                        })
                        .collect()
                } else {
                    vec![]
                },
                closed: true,
            }
        })
        .collect();
    Some((
        Rect::new(bounds.x0, bounds.y0, bounds.x0 + w, bounds.y0 + h),
        outlines,
    ))
}

fn store(s: &mut Shape, outlines: Vec<Subpath>) {
    let mut outlines = outlines.into_iter();
    s.clear_outline();
    if let Some(first) = outlines.next() {
        s.points = first.points;
        s.handles = first.handles;
        s.closed = first.closed;
        s.subpaths = outlines.collect();
    }
}

fn evaluate(shapes: &[Shape], children: &[usize], operation: &str) -> Result<BezPath, String> {
    let op = match operation {
        "subtract" => BinaryOp::Difference,
        "intersect" => BinaryOp::Intersection,
        "exclude" => BinaryOp::Xor,
        _ => BinaryOp::Union,
    };
    let mut result: Option<BezPath> = None;
    for &c in children {
        let next = area(shapes, &shapes[c])?;
        result = Some(match result {
            None => simplify(&next)?,
            Some(all) => combine(&all, &next, op)?,
        });
    }
    Ok(result.unwrap_or_default())
}

/// Recomputes a Boolean group's outline and bounds from its visible children.
pub(crate) fn rebuild(shapes: &mut [Shape], index: usize, children: &[usize]) {
    let operation = shapes[index].boolean.clone();
    let outline = evaluate(shapes, children, &operation)
        .ok()
        .and_then(|path| normalized(&path));
    if let Some((bounds, outlines)) = outline {
        store(&mut shapes[index], outlines);
        groups::place(
            shapes,
            index,
            bounds.x0,
            bounds.y0,
            bounds.width(),
            bounds.height(),
        );
    } else {
        // Nothing is left to paint. Keep the children's extent so the layer can
        // still be selected and edited.
        shapes[index].clear_outline();
        let boxes = children.iter().map(|&c| {
            let (x, y, w, h) = shapes[c].visual_bounds();
            Rect::new(x, y, x + w, y + h)
        });
        if let Some(b) = boxes.reduce(|a, b| a.union(b)) {
            groups::place(
                shapes,
                index,
                b.x0,
                b.y0,
                b.width().max(1.0),
                b.height().max(1.0),
            );
        }
    }
}

/// Figma paints the result with the source's fill, or with its stroke's paint
/// when it has no fill.
fn adopt_paint(target: &mut Shape, source: &Shape) {
    let mut a = source.appearance.clone().unwrap_or_else(|| {
        serde_json::from_value(serde_json::json!({
            "opacity":1.0,"corner_radius":0.0,"fill_enabled":fills(source),
            "stroke_enabled":strokes(source),"stroke_color":source.fill,
        }))
        .unwrap()
    });
    target.fill = source.fill.clone();
    target.fill_style = source.fill_style;
    let mut bindings = source.variable_bindings.clone();
    if !a.fill_enabled && a.stroke_enabled {
        target.fill = a.stroke_color.clone();
        target.fill_style = source.stroke_style;
        a.gradient = a.stroke_gradient.take();
        a.fills = a.strokes.take();
        a.fill_opacity = a.stroke_opacity;
        a.fill_enabled = true;
        a.fill_hidden = a.stroke_hidden;
        bindings.clear();
    }
    bindings.retain(|key, _| key == "fill" || key.starts_with("appearance.fill"));
    target.variable_bindings = bindings;
    target.stroke_style = 0;
    target.effect_style = 0;
    a.strokes = None;
    a.stroke_gradient = None;
    a.stroke_enabled = false;
    a.stroke_hidden = false;
    a.stroke_dash.clear();
    a.stroke_start = None;
    a.stroke_end = None;
    a.corner_radius = 0.0;
    a.corner_radii = None;
    a.shadows.clear();
    a.layer_blur = 0.0;
    a.layer_blur_present = false;
    a.backdrop_blur = 0.0;
    a.backdrop_blur_present = false;
    a.opacity = 1.0;
    a.blend_mode = "pass-through".into();
    target.appearance = Some(a);
}

/// The layer whose paint a result takes: a group defers to its topmost shape.
fn paint_source<'a>(shapes: &'a [Shape], s: &'a Shape) -> &'a Shape {
    let mut source = s;
    while source.kind == "group" && source.boolean.is_empty() {
        let Some(top) = shapes
            .iter()
            .rfind(|c| c.parent_id == source.id && !c.hidden)
        else {
            break;
        };
        source = top;
    }
    source
}

impl Editor {
    fn check_combinable(&self, ids: &[u32]) -> Result<(), String> {
        let shapes = &self.document.shapes;
        let mut pending = ids.to_vec();
        while let Some(id) = pending.pop() {
            let s = shapes.iter().find(|s| s.id == id).unwrap();
            combinable(s)?;
            if !s.mask.is_empty() && !ids.contains(&id) {
                return Err("Remove the mask before combining or flattening these layers".into());
            }
            pending.extend(shapes.iter().filter(|c| c.parent_id == id).map(|c| c.id));
        }
        Ok(())
    }
}

#[wasm_bindgen]
impl Editor {
    /// Combines the selection into a Boolean layer, or changes the operation of
    /// the selected Boolean layer. Returns the layer's ID.
    pub fn combine_shapes(&mut self, json: &str, operation: &str) -> Result<u32, String> {
        let Some((_, name)) = OPERATIONS.iter().find(|(op, _)| *op == operation) else {
            return Err("Choose union, subtract, intersect or exclude".into());
        };
        let ids = groups::roots(&self.document.shapes, &self.selection_ids(json)?);
        groups::unlocked(&self.document.shapes, &ids)?;
        if let [id] = ids[..] {
            let mut document = self.document.clone();
            let s = document.shapes.iter_mut().find(|s| s.id == id).unwrap();
            if !s.boolean.is_empty() {
                let before = s.clone();
                if OPERATIONS.iter().any(|(_, n)| *n == s.name) {
                    s.name = (*name).into();
                }
                s.boolean = operation.into();
                components::record_overrides(&before, s)?;
                self.commit(document)?;
                return Ok(id);
            }
        }
        self.check_combinable(&ids)?;
        let order: Vec<&Shape> = self
            .document
            .shapes
            .iter()
            .filter(|s| ids.contains(&s.id))
            .collect();
        let source = if operation == "subtract" {
            order[0]
        } else {
            order[order.len() - 1]
        };
        let source = paint_source(&self.document.shapes, source).clone();
        let (mut document, id) = self.grouped(json)?;
        let group = document.shapes.iter_mut().find(|s| s.id == id).unwrap();
        adopt_paint(group, &source);
        group.name = (*name).into();
        group.boolean = operation.into();
        self.commit(document)?;
        self.next_id = self.next_id.max(id + 1);
        Ok(id)
    }

    /// Replaces the selection with one editable vector. Returns its ID.
    pub fn flatten_shapes(&mut self, json: &str) -> Result<u32, String> {
        let ids = groups::roots(&self.document.shapes, &self.selection_ids(json)?);
        groups::unlocked(&self.document.shapes, &ids)?;
        self.check_combinable(&ids)?;
        // One shape keeps its stroke and rotation; anything else becomes the
        // combined outline of a temporary Union.
        let single = ids.len() == 1
            && self
                .document
                .shapes
                .iter()
                .any(|s| s.id == ids[0] && (s.kind != "group" || !s.boolean.is_empty()));
        let (mut document, id) = if single {
            (self.document.clone(), ids[0])
        } else {
            let (mut document, id) = self.grouped(json)?;
            let top = document
                .shapes
                .iter()
                .rfind(|s| ids.contains(&s.id))
                .unwrap()
                .clone();
            let source = paint_source(&document.shapes, &top).clone();
            let index = document.shapes.iter().position(|s| s.id == id).unwrap();
            let children: Vec<usize> = (0..document.shapes.len())
                .filter(|&i| document.shapes[i].parent_id == id && !document.shapes[i].hidden)
                .collect();
            let path = evaluate(&document.shapes, &children, "union")?;
            let (bounds, outlines) =
                normalized(&path).ok_or("There is no visible shape to flatten")?;
            let group = &mut document.shapes[index];
            adopt_paint(group, &source);
            group.name = top.name.clone();
            store(group, outlines);
            group.x = bounds.x0;
            group.y = bounds.y0;
            group.width = bounds.width();
            group.height = bounds.height();
            (document, id)
        };
        let original = document.shapes.iter().find(|s| s.id == id).unwrap().clone();
        if single && original.kind != "group" && !original.points.is_empty() {
            return Ok(id); // Already a vector.
        }
        let mut vector = original.clone();
        if vector.kind == "image" {
            return Err("Images can't be flattened".into());
        }
        if single && original.kind != "group" {
            let (_, outlines) =
                normalized(&geometry(&original)).ok_or("There is no visible shape to flatten")?;
            store(&mut vector, outlines);
            if let Some(a) = &mut vector.appearance {
                a.corner_radius = 0.0;
                a.corner_radii = None;
            }
            vector
                .variable_bindings
                .retain(|key, _| !key.starts_with("appearance.corner"));
        }
        if vector.points.is_empty() {
            return Err("There is no visible shape to flatten".into());
        }
        vector.kind = "pen".into();
        vector.boolean.clear();
        if vector.points.len() > 4096 {
            return Err("The flattened shape would exceed 4096 anchors".into());
        }
        if vector.subpaths.is_empty() {
            contain_handles(&mut vector);
        }
        if original.component.is_some() {
            components::record_overrides(&original, &mut vector)?;
        }
        let mut removed = std::collections::HashSet::from([id]);
        loop {
            let before = removed.len();
            for s in &document.shapes {
                if removed.contains(&s.parent_id) {
                    removed.insert(s.id);
                }
            }
            if removed.len() == before {
                break;
            }
        }
        document
            .shapes
            .retain(|s| s.id == id || !removed.contains(&s.id));
        let index = document.shapes.iter().position(|s| s.id == id).unwrap();
        document.shapes[index] = vector;
        self.commit(document)?;
        self.next_id = self.next_id.max(id + 1);
        Ok(id)
    }

    /// Turns strokes into filled vectors. A shape that also has a fill keeps
    /// it, with the stroke as a new layer above. Returns the resulting IDs.
    pub fn outline_strokes(&mut self, json: &str) -> Result<String, String> {
        let roots = groups::roots(&self.document.shapes, &self.selection_ids(json)?);
        groups::unlocked(&self.document.shapes, &roots)?;
        let mut document = self.document.clone();
        // Look inside groups, which have no stroke of their own.
        let mut targets = vec![];
        let mut pending: Vec<u32> = roots.into_iter().rev().collect();
        while let Some(id) = pending.pop() {
            let s = document.shapes.iter().find(|s| s.id == id).unwrap();
            if s.kind == "group" && s.boolean.is_empty() {
                let inside = document.shapes.iter().filter(|c| c.parent_id == id);
                pending.extend(inside.map(|c| c.id));
            } else if s.kind != "text"
                && s.kind != "frame"
                && s.control.is_none()
                && strokes(s)
                && !s
                    .appearance
                    .as_ref()
                    .is_some_and(|a| a.stroke_opacity == 0.0)
                && (s.stroke_width > 0.0 || s.border_widths.is_some())
            {
                targets.push(id);
            }
        }
        if targets.is_empty() {
            return Err("Select a shape or vector with a stroke".into());
        }
        let mut next = self.next_id;
        let mut result = vec![];
        for id in targets {
            let index = document.shapes.iter().position(|s| s.id == id).unwrap();
            let original = document.shapes[index].clone();
            let split = fills(&original);
            if !original.mask.is_empty() {
                return Err("Remove the mask before outlining its stroke".into());
            }
            if document
                .shapes
                .iter()
                .any(|p| p.id == original.parent_id && !p.boolean.is_empty())
            {
                return Err("Outline the whole Boolean layer, or flatten it first".into());
            }
            let Some((bounds, outlines)) = normalized(&stroke_area(&original)?) else {
                continue; // Nothing of this stroke is visible.
            };
            let mut stroke = original.clone();
            store(&mut stroke, outlines);
            if stroke.points.len() > 4096 {
                return Err("The outlined stroke would exceed 4096 anchors".into());
            }
            let mut paint = original.clone();
            let mut a = paint.appearance.take().unwrap_or_else(|| {
                serde_json::from_value(serde_json::json!({
                    "opacity":1.0,"corner_radius":0.0,"fill_enabled":false,
                    "stroke_enabled":true,"stroke_color":original.fill,
                }))
                .unwrap()
            });
            a.fill_enabled = false;
            paint.appearance = Some(a.clone());
            adopt_paint(&mut stroke, &paint);
            let look = stroke.appearance.as_mut().unwrap();
            let source = Rect::new(
                original.x,
                original.y,
                original.x + original.width,
                original.y + original.height,
            );
            for g in look.gradient.iter_mut().chain(
                look.fills
                    .iter_mut()
                    .flatten()
                    .filter_map(|p| p.gradient.as_mut()),
            ) {
                rebase_gradient(g, source, bounds);
            }
            look.opacity = a.opacity;
            look.blend_mode = a.blend_mode;
            if !split {
                look.shadows = a.shadows;
                look.layer_blur = a.layer_blur;
                look.layer_blur_enabled = a.layer_blur_enabled;
                look.layer_blur_present = a.layer_blur_present;
                stroke.effect_style = original.effect_style;
            }
            stroke.kind = "pen".into();
            stroke.boolean.clear();
            stroke.image = None;
            stroke.border_widths = None;
            stroke.name = format!("{} (Stroke)", original.name);
            // The new box starts elsewhere in the layer's rotated frame.
            let (sin, cos) = original.rotation.to_radians().sin_cos();
            let (dx, dy) = (bounds.x0 - original.x, bounds.y0 - original.y);
            stroke.x = original.x + dx * cos + dy * sin;
            stroke.y = original.y - dx * sin + dy * cos;
            stroke.width = bounds.width();
            stroke.height = bounds.height();
            if stroke.subpaths.is_empty() {
                contain_handles(&mut stroke);
            }
            stroke.layout_item.fill_width = false;
            stroke.layout_item.fill_height = false;
            if split {
                if next == u32::MAX {
                    return Err("Shape ID limit reached".into());
                }
                stroke.id = next;
                next += 1;
                stroke.component = None;
                stroke.prototype = None;
                stroke.additional_interactions.clear();
                stroke.behaviors.clear();
                stroke.flow_name.clear();
                stroke.layout_class.clear();
                stroke.custom_css.clear();
                // Stay over the fill instead of taking a place in a flow.
                stroke.layout_item.absolute = document
                    .shapes
                    .iter()
                    .any(|p| p.id == original.parent_id && p.auto_layout.is_some());
                let fill = &mut document.shapes[index];
                fill.stroke_style = 0;
                fill.border_widths = None;
                fill.variable_bindings.retain(|key, _| {
                    !key.starts_with("appearance.stroke")
                        && key != "stroke_width"
                        && key != "border_widths"
                });
                let a = fill.appearance.get_or_insert_with(|| {
                    serde_json::from_value(serde_json::json!({
                        "opacity":1.0,"corner_radius":0.0,"fill_enabled":true,
                        "stroke_enabled":false,"stroke_color":original.fill,
                    }))
                    .unwrap()
                });
                a.strokes = a.strokes.as_ref().map(|_| vec![]);
                a.stroke_gradient = None;
                a.stroke_enabled = false;
                a.stroke_hidden = false;
                components::record_overrides(&original, fill)?;
                result.extend([id, stroke.id]);
                document.shapes.insert(index + 1, stroke);
            } else {
                components::record_overrides(&original, &mut stroke)?;
                document.shapes[index] = stroke;
                result.push(id);
                // A Boolean layer's sources are gone once it is an outline.
                let mut removed = std::collections::HashSet::from([id]);
                for s in &document.shapes {
                    if removed.contains(&s.parent_id) {
                        removed.insert(s.id);
                    }
                }
                document
                    .shapes
                    .retain(|s| s.id == id || !removed.contains(&s.id));
            }
        }
        if result.is_empty() {
            return Err("There is no visible stroke to outline".into());
        }
        self.commit(document)?;
        self.next_id = self.next_id.max(next);
        Ok(serde_json::to_string(&result).unwrap())
    }
}

/// Keeps a gradient where it was when the box it is measured in changes.
fn rebase_gradient(g: &mut Gradient, from: Rect, to: Rect) {
    let scale = [from.width() / to.width(), from.height() / to.height()];
    let offset = [
        (from.x0 - to.x0) / to.width(),
        (from.y0 - to.y0) / to.height(),
    ];
    let radius = |g: &Gradient| (g.end[0] - g.start[0]).hypot(g.end[1] - g.start[1]);
    let before = radius(g);
    for p in [&mut g.start, &mut g.end] {
        for i in 0..2 {
            p[i] = p[i] * scale[i] + offset[i];
        }
    }
    if g.kind == "radial" || g.radial_transform.is_some() {
        let ratio = before / radius(g).max(1e-9);
        let m = g.radial_transform.get_or_insert([1.0, 0.0, 0.0, 1.0]);
        for i in 0..4 {
            m[i] *= scale[i % 2] * ratio;
        }
    }
}

/// Ordinary paths keep their handles inside their bounds.
fn contain_handles(s: &mut Shape) {
    let all: Vec<[f64; 2]> = s
        .points
        .iter()
        .copied()
        .chain(s.handles.iter().flatten().copied())
        .collect();
    let low = [0, 1].map(|i| all.iter().map(|p| p[i]).fold(0.0, f64::min));
    let high = [0, 1].map(|i| all.iter().map(|p| p[i]).fold(1.0, f64::max));
    if low == [0.0; 2] && high == [1.0; 2] {
        return;
    }
    let fit = |p: &mut [f64; 2]| {
        for i in 0..2 {
            p[i] = ((p[i] - low[i]) / (high[i] - low[i])).clamp(0.0, 1.0);
        }
    };
    s.points.iter_mut().for_each(fit);
    s.handles.iter_mut().flatten().for_each(fit);
    let (dx, dy) = (low[0] * s.width, low[1] * s.height);
    // Growing the box moves the origin the layer rotates around.
    let (sin, cos) = s.rotation.to_radians().sin_cos();
    s.x += dx * cos + dy * sin;
    s.y += -dx * sin + dy * cos;
    s.width *= high[0] - low[0];
    s.height *= high[1] - low[1];
}

#[cfg(test)]
mod tests {
    use super::*;
    fn editor(shapes: serde_json::Value) -> (Editor, String) {
        let mut e = Editor::new();
        let mut ids = vec![];
        for s in shapes.as_array().unwrap() {
            let id = e
                .add(
                    s["kind"].as_str().unwrap(),
                    s["x"].as_f64().unwrap(),
                    s["y"].as_f64().unwrap(),
                )
                .unwrap();
            let mut now = e
                .document
                .shapes
                .iter()
                .find(|s| s.id == id)
                .unwrap()
                .clone();
            now.width = s["w"].as_f64().unwrap();
            now.height = s["h"].as_f64().unwrap();
            now.x = s["x"].as_f64().unwrap();
            now.y = s["y"].as_f64().unwrap();
            now.rotation = s["r"].as_f64().unwrap_or(0.0);
            if let Some(f) = s["fill"].as_str() {
                now.fill = f.into();
            }
            e.update_many(&serde_json::to_string(&[now]).unwrap())
                .unwrap();
            ids.push(id);
        }
        (e, serde_json::to_string(&ids).unwrap())
    }
    fn shape(e: &Editor, id: u32) -> &Shape {
        e.document.shapes.iter().find(|s| s.id == id).unwrap()
    }
    fn area_of(s: &Shape) -> f64 {
        geometry(s).area().abs()
    }
    fn squares() -> serde_json::Value {
        serde_json::json!([
            {"kind":"rectangle","x":0,"y":0,"w":100,"h":100,"fill":"#112233"},
            {"kind":"rectangle","x":50,"y":50,"w":100,"h":100,"fill":"#445566"}])
    }
    #[test]
    fn operations_match_exact_geometry_paint_and_bounds() {
        for (op, size, fill, bounds) in [
            ("union", 17500.0, "#445566", [0.0, 0.0, 150.0, 150.0]),
            ("subtract", 7500.0, "#112233", [0.0, 0.0, 100.0, 100.0]),
            ("intersect", 2500.0, "#445566", [50.0, 50.0, 50.0, 50.0]),
            ("exclude", 15000.0, "#445566", [0.0, 0.0, 150.0, 150.0]),
        ] {
            let (mut e, ids) = editor(squares());
            let id = e.combine_shapes(&ids, op).unwrap();
            let s = shape(&e, id);
            assert!((area_of(s) - size).abs() < 0.1, "{op} {}", area_of(s));
            assert_eq!(s.fill, fill);
            for (a, b) in [s.x, s.y, s.width, s.height].iter().zip(bounds) {
                assert!((a - b).abs() < 0.01, "{op} bounds");
            }
            assert_eq!(e.document.shapes.len(), 3);
            e.undo().unwrap();
            assert_eq!(e.document.shapes.len(), 2);
        }
    }
    #[test]
    fn a_hole_is_unpainted_and_children_stay_live() {
        let (mut e, ids) = editor(serde_json::json!([
            {"kind":"ellipse","x":0,"y":0,"w":100,"h":100},{"kind":"ellipse","x":30,"y":30,"w":40,"h":40}]));
        let id = e.combine_shapes(&ids, "subtract").unwrap();
        assert_eq!(shape(&e, id).subpaths.len(), 1);
        assert_eq!(shape(&e, id).points.len(), 4);
        assert_eq!(e.hit_test(50.0, 50.0), 0);
        assert_ne!(e.hit_test(50.0, 10.0), 0);
        let mut inner = e
            .document
            .shapes
            .iter()
            .find(|s| s.x == 30.0)
            .unwrap()
            .clone();
        inner.x = 200.0;
        e.update_many(&serde_json::to_string(&[inner]).unwrap())
            .unwrap();
        assert!(shape(&e, id).subpaths.is_empty());
        let json = e.snapshot();
        e.load(&json).unwrap();
        assert_eq!(shape(&e, id).boolean, "subtract");
    }
    #[test]
    fn changing_the_operation_renames_and_ungroup_restores() {
        let (mut e, ids) = editor(squares());
        let id = e.combine_shapes(&ids, "union").unwrap();
        assert_eq!(e.combine_shapes(&format!("[{id}]"), "exclude").unwrap(), id);
        assert_eq!(shape(&e, id).name, "Exclude");
        e.ungroup_many(&format!("[{id}]")).unwrap();
        assert_eq!(e.document.shapes.len(), 2);
    }
    #[test]
    fn flatten_keeps_the_result_and_removes_the_sources() {
        let (mut e, ids) = editor(serde_json::json!([
            {"kind":"rectangle","x":0,"y":0,"w":100,"h":100,"r":30},{"kind":"ellipse","x":20,"y":20,"w":50,"h":50}]));
        let id = e.combine_shapes(&ids, "exclude").unwrap();
        let before = area_of(shape(&e, id));
        let flat = e.flatten_shapes(&format!("[{id}]")).unwrap();
        let s = shape(&e, flat);
        assert_eq!((s.kind.as_str(), s.name.as_str()), ("pen", "Exclude"));
        assert_eq!(e.document.shapes.len(), 1);
        assert!((area_of(s) - before).abs() < 0.5);
        let (mut e, ids) = editor(squares());
        let flat = e.flatten_shapes(&ids).unwrap();
        assert!((area_of(shape(&e, flat)) - 17500.0).abs() < 0.1);
        assert_eq!(e.document.shapes.len(), 1);
    }
    #[test]
    fn resizing_a_boolean_scales_its_children_and_outline() {
        let (mut e, ids) = editor(squares());
        let id = e.combine_shapes(&ids, "subtract").unwrap();
        let mut s = shape(&e, id).clone();
        s.width *= 2.0;
        s.height *= 2.0;
        e.update_many(&serde_json::to_string(&[s]).unwrap())
            .unwrap();
        assert!((shape(&e, id).width - 200.0).abs() < 0.01);
        assert!((area_of(shape(&e, id)) - 30000.0).abs() < 1.0);
    }
    #[test]
    fn a_line_contributes_its_stroke_and_text_is_refused() {
        let (mut e, ids) = editor(squares());
        let line = e
            .insert(&serde_json::json!({"id":0,"kind":"line","name":"Line","x":200,"y":0,"width":1,"height":100,"fill":"#abcdef","text":"","hidden":false,"points":[[0,0],[0,1]],"stroke_width":10,
                "appearance":{"opacity":1,"corner_radius":0,"fill_enabled":false,"stroke_enabled":true,"stroke_color":"#abcdef","stroke_cap":"butt"}}).to_string())
            .unwrap();
        let mut all: Vec<u32> = serde_json::from_str(&ids).unwrap();
        all.push(line);
        let id = e
            .combine_shapes(&serde_json::to_string(&all).unwrap(), "union")
            .unwrap();
        assert!((area_of(shape(&e, id)) - 18500.0).abs() < 0.5);
        assert_eq!(shape(&e, id).fill, "#abcdef");
        let text = e.add("text", 0.0, 0.0).unwrap();
        assert!(e
            .combine_shapes(&format!("[{id},{text}]"), "union")
            .unwrap_err()
            .contains("Text"));
    }
    // Compares every operation with the rule applied to sampled points, over
    // many seeded arrangements including rotation, rounding and shared edges.
    #[test]
    fn outlining_a_stroke_keeps_the_fill_and_its_painted_area() {
        for (alignment, area, bounds) in [
            (
                "inside",
                100.0 * 60.0 - 80.0 * 40.0,
                [0.0, 0.0, 100.0, 60.0],
            ),
            (
                "outside",
                120.0 * 80.0 - 6000.0,
                [-10.0, -10.0, 120.0, 80.0],
            ),
        ] {
            let (mut e, ids) =
                editor(serde_json::json!([{"kind":"rectangle","x":0,"y":0,"w":100,"h":60}]));
            let mut s = e.document.shapes[0].clone();
            s.name = "Card".into();
            s.stroke_width = 10.0;
            s.appearance = serde_json::from_value(serde_json::json!({"opacity":0.5,"corner_radius":0,"fill_enabled":true,"stroke_enabled":true,
                "stroke_color":"#ff0000","stroke_alignment":alignment,"stroke_join":"miter"}))
            .unwrap();
            e.update_many(&serde_json::to_string(&[s]).unwrap())
                .unwrap();
            let made: Vec<u32> = serde_json::from_str(&e.outline_strokes(&ids).unwrap()).unwrap();
            assert_eq!(made.len(), 2);
            let (fill, stroke) = (shape(&e, made[0]), shape(&e, made[1]));
            assert!(!strokes(fill) && fills(fill) && !strokes(stroke));
            assert_eq!(stroke.name, "Card (Stroke)");
            assert_eq!(stroke.fill, "#ff0000");
            assert_eq!(stroke.appearance.as_ref().unwrap().opacity, 0.5);
            assert!((area_of(stroke) - area).abs() < 0.5, "{}", area_of(stroke));
            for (a, b) in [stroke.x, stroke.y, stroke.width, stroke.height]
                .iter()
                .zip(bounds)
            {
                assert!((a - b).abs() < 0.01, "{alignment}");
            }
            e.undo().unwrap();
            assert_eq!(e.document.shapes.len(), 1);
            assert!(strokes(&e.document.shapes[0]));
        }
    }
    #[test]
    fn outlined_arrows_match_hit_testing_when_rotated() {
        for kind in ["none", "line", "triangle", "circle", "diamond"] {
            let mut e = Editor::new();
            let id = e
                .insert(&serde_json::json!({"id":0,"kind":"line","name":"Line","x":50,"y":80,"width":200,"height":100,"rotation":30,"fill":"#abcdef","text":"","hidden":false,"points":[[0,0],[1,1]],"stroke_width":10,
                    "appearance":{"opacity":1,"corner_radius":0,"fill_enabled":false,"stroke_enabled":true,"stroke_color":"#abcdef","stroke_cap":"round","stroke_end":kind}}).to_string())
                .unwrap();
            let before = e.document.clone();
            e.outline_strokes(&format!("[{id}]")).unwrap();
            let s = shape(&e, id);
            assert_eq!((s.kind.as_str(), s.name.as_str()), ("pen", "Line (Stroke)"));
            let old = before.shapes.iter().find(|s| s.id == id).unwrap();
            let (mut checked, mut wrong) = (0, 0);
            for x in (-60..400).step_by(3) {
                for y in (-60..400).step_by(3) {
                    let (x, y) = (f64::from(x), f64::from(y));
                    let was = shape_contains(old, x, y);
                    let (lx, ly) = s.unrotate_point(x, y);
                    checked += usize::from(was);
                    wrong += usize::from(was != covers(s, lx, ly));
                }
            }
            assert!(
                checked > 100 && wrong * 25 < checked,
                "{kind}: {wrong}/{checked}"
            );
        }
    }
    #[test]
    fn random_arrangements_agree_with_point_sampling() {
        let mut seed = 0x2545_f491_4f6c_dd1d_u64;
        let mut random = |n: u64| {
            seed ^= seed << 13;
            seed ^= seed >> 7;
            seed ^= seed << 17;
            (seed % n) as f64
        };
        let mut e = Editor::new();
        let base = e.add("rectangle", 0.0, 0.0).unwrap();
        let base = shape(&e, base).clone();
        for round in 0..400 {
            let shapes: Vec<Shape> = (0..3)
                .map(|i| {
                    let mut s = base.clone();
                    s.id = i + 1;
                    s.kind = if random(2) == 0.0 {
                        "rectangle"
                    } else {
                        "ellipse"
                    }
                    .into();
                    (s.x, s.y) = (random(12) * 10.0, random(12) * 10.0);
                    (s.width, s.height) = (10.0 + random(9) * 10.0, 10.0 + random(9) * 10.0);
                    if random(3) == 0.0 {
                        s.rotation = random(360);
                    }
                    if let Some(a) = &mut s.appearance {
                        a.stroke_enabled = false;
                        a.corner_radius = random(3) * 8.0;
                    }
                    s
                })
                .collect();
            let parts: Vec<BezPath> = shapes.iter().map(|s| area(&shapes, s).unwrap()).collect();
            for (op, _) in OPERATIONS {
                let result = evaluate(&shapes, &[0, 1, 2], op).unwrap();
                let mut wrong = 0;
                for _ in 0..200 {
                    let p = Point::new(
                        random(2200) / 10.0 - 20.0 + 0.037,
                        random(2200) / 10.0 - 20.0 + 0.041,
                    );
                    let i: Vec<bool> = parts.iter().map(|q| q.winding(p) != 0).collect();
                    let want = match op {
                        "union" => i[0] || i[1] || i[2],
                        "subtract" => i[0] && !i[1] && !i[2],
                        "intersect" => i[0] && i[1] && i[2],
                        _ => i[0] ^ i[1] ^ i[2],
                    };
                    wrong += usize::from((result.winding(p) != 0) != want);
                }
                assert!(
                    wrong <= 1,
                    "round {round} {op}: {wrong} of 200 points differ"
                );
            }
        }
    }
}
