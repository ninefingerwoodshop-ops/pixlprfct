//! Use as mask. A mask is hidden and limits where the siblings painted above
//! it show, until the next mask among the same siblings.
use super::*;
use std::collections::HashMap;

const TYPES: [&str; 3] = ["alpha", "vector", "luminance"];

pub(crate) fn validate(shape: &Shape) -> Result<(), String> {
    if shape.mask.is_empty() || TYPES.contains(&shape.mask.as_str()) {
        Ok(())
    } else {
        Err("Invalid mask type".into())
    }
}

/// Layers directly on the page or in a Boolean layer cannot be masks.
pub(crate) fn normalize(shapes: &mut [Shape]) {
    let plain: std::collections::HashSet<u32> = shapes
        .iter()
        .filter(|s| s.boolean.is_empty())
        .map(|s| s.id)
        .collect();
    for s in shapes {
        if !s.mask.is_empty() && !plain.contains(&s.parent_id) {
            s.mask.clear();
        }
    }
}

/// The mask that applies to each masked layer.
pub(crate) fn assign<'a>(order: &[&'a Shape]) -> HashMap<u32, &'a Shape> {
    let mut current: HashMap<u32, &Shape> = HashMap::new();
    let mut result = HashMap::new();
    for &s in order {
        if s.parent_id == 0 {
            continue;
        }
        if !s.mask.is_empty() {
            // A hidden mask has no effect, and does not end an earlier one.
            if !s.hidden {
                current.insert(s.parent_id, s);
            }
        } else if let Some(mask) = current.get(&s.parent_id) {
            result.insert(s.id, *mask);
        }
    }
    result
}

/// Whether the mask over `s`, if any, lets a point in its parent's space show.
pub(crate) fn shown(
    masked: &HashMap<u32, &Shape>,
    order: &[&Shape],
    s: &Shape,
    x: f64,
    y: f64,
) -> bool {
    masked
        .get(&s.id)
        .is_none_or(|mask| covers(masked, order, mask, x, y))
}

fn covers(masked: &HashMap<u32, &Shape>, order: &[&Shape], s: &Shape, x: f64, y: f64) -> bool {
    if s.hidden {
        return false;
    }
    if s.kind != "group" || !s.boolean.is_empty() {
        return shape_contains(s, x, y);
    }
    let (x, y) = s.unrotate_point(x, y);
    order.iter().any(|c| {
        c.parent_id == s.id
            && c.mask.is_empty()
            && shown(masked, order, c, x, y)
            && covers(masked, order, c, x, y)
    })
}

#[wasm_bindgen]
impl Editor {
    /// Uses the bottom selected layer as a mask for the others, in a new "Mask
    /// group". A selection of masks stops masking instead. Returns the mask's ID.
    pub fn toggle_mask(&mut self, json: &str) -> Result<u32, String> {
        let shapes = &self.document.shapes;
        let ids = groups::roots(shapes, &self.selection_ids(json)?);
        groups::unlocked(shapes, &ids)?;
        let get = |id: u32| shapes.iter().find(|s| s.id == id);
        let selected: Vec<&Shape> = ids.iter().filter_map(|&id| get(id)).collect();
        let remove = selected.iter().all(|s| !s.mask.is_empty());
        let in_group =
            selected.len() == 1 && get(selected[0].parent_id).is_some_and(|p| p.kind == "group");
        if selected
            .iter()
            .any(|s| get(s.parent_id).is_some_and(|p| !p.boolean.is_empty()))
        {
            return Err("Layers inside a Boolean layer can't be masks".into());
        }
        if remove || in_group {
            let mut document = self.document.clone();
            for s in document.shapes.iter_mut().filter(|s| ids.contains(&s.id)) {
                let before = s.clone();
                s.mask = if remove { "" } else { "alpha" }.into();
                components::record_overrides(&before, s)?;
            }
            self.commit(document)?;
            return Ok(ids[0]);
        }
        let (mut document, group) = self.grouped(json)?;
        let mut mask = 0;
        for s in &mut document.shapes {
            if s.id == group {
                s.name = "Mask group".into();
            } else if s.parent_id == group && mask == 0 {
                s.mask = "alpha".into();
                mask = s.id;
            }
        }
        self.commit(document)?;
        self.next_id = self.next_id.max(group + 1);
        Ok(mask)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn get(e: &Editor, id: u32) -> Shape {
        e.document
            .shapes
            .iter()
            .find(|s| s.id == id)
            .unwrap()
            .clone()
    }
    fn add(e: &mut Editor, kind: &str, b: [f64; 4]) -> u32 {
        let id = e.add(kind, 0.0, 0.0).unwrap();
        let mut s = get(e, id);
        (s.x, s.y, s.width, s.height) = (b[0], b[1], b[2], b[3]);
        e.update(&serde_json::to_string(&s).unwrap()).unwrap();
        id
    }
    fn bounds(s: &Shape) -> [f64; 4] {
        [s.x, s.y, s.width, s.height]
    }
    fn edit(e: &mut Editor, id: u32, f: impl Fn(&mut Shape)) {
        let mut s = get(e, id);
        f(&mut s);
        e.update(&serde_json::to_string(&s).unwrap()).unwrap();
    }

    #[test]
    fn masks_with_the_bottom_layer_and_toggles_off() {
        let mut e = Editor::new();
        let rect = add(&mut e, "rectangle", [100.0, 100.0, 100.0, 100.0]);
        let ellipse = add(&mut e, "ellipse", [50.0, 50.0, 100.0, 100.0]);
        let before = e.snapshot();
        assert_eq!(e.toggle_mask(&format!("[{ellipse},{rect}]")).unwrap(), rect);
        let group = get(&e, rect).parent_id;
        assert_eq!(get(&e, group).name, "Mask group");
        assert_eq!(get(&e, rect).mask, "alpha");
        assert_eq!(bounds(&get(&e, group)), [100.0, 100.0, 100.0, 100.0]);
        // Masked away, visible, and the empty part of the mask.
        assert_eq!(e.hit_test(75.0, 100.0), 0);
        assert_eq!(e.hit_test(120.0, 120.0), ellipse);
        assert_eq!(e.hit_test(190.0, 190.0), rect);
        edit(&mut e, rect, |s| s.hidden = true);
        assert_eq!(bounds(&get(&e, group)), [50.0, 50.0, 100.0, 100.0]);
        assert_eq!(e.hit_test(75.0, 100.0), ellipse);
        edit(&mut e, rect, |s| s.hidden = false);
        e.toggle_mask(&format!("[{rect}]")).unwrap();
        assert!(get(&e, rect).mask.is_empty());
        assert_eq!(bounds(&get(&e, group)), [50.0, 50.0, 150.0, 150.0]);
        // Inside a group a single layer becomes a mask in place.
        assert_eq!(e.toggle_mask(&format!("[{rect}]")).unwrap(), rect);
        assert_eq!(get(&e, rect).parent_id, group);
        for _ in 0..5 {
            e.undo().unwrap();
        }
        assert_eq!(e.snapshot(), before);
    }

    #[test]
    fn a_second_mask_starts_a_new_run() {
        let mut e = Editor::new();
        let first = add(&mut e, "rectangle", [0.0, 0.0, 50.0, 50.0]);
        let second = add(&mut e, "rectangle", [100.0, 0.0, 50.0, 50.0]);
        let top = add(&mut e, "rectangle", [0.0, 0.0, 300.0, 50.0]);
        e.toggle_mask(&format!("[{first},{second},{top}]")).unwrap();
        e.toggle_mask(&format!("[{second}]")).unwrap();
        assert_eq!(e.hit_test(125.0, 25.0), top);
        assert_eq!(e.hit_test(25.0, 25.0), first);
        assert_eq!(e.hit_test(250.0, 25.0), 0);
        let group = get(&e, first).parent_id;
        assert_eq!(bounds(&get(&e, group)), [0.0, 0.0, 150.0, 50.0]);
    }

    #[test]
    fn masks_need_a_plain_parent_and_a_known_type() {
        let mut e = Editor::new();
        let a = add(&mut e, "rectangle", [0.0, 0.0, 50.0, 50.0]);
        let b = add(&mut e, "ellipse", [0.0, 0.0, 80.0, 80.0]);
        e.toggle_mask(&format!("[{a},{b}]")).unwrap();
        let group = get(&e, a).parent_id;
        let mut s = get(&e, a);
        s.mask = "other".into();
        assert!(e.update(&serde_json::to_string(&s).unwrap()).is_err());
        for kind in ["vector", "luminance"] {
            edit(&mut e, a, |s| s.mask = kind.into());
            assert_eq!(get(&e, a).mask, kind);
        }
        assert!(e.flatten_shapes(&format!("[{group}]")).is_err());
        e.ungroup_many(&format!("[{group}]")).unwrap();
        assert!(get(&e, a).mask.is_empty());
        let boolean = e.combine_shapes(&format!("[{a},{b}]"), "union").unwrap();
        assert!(e.toggle_mask(&format!("[{a}]")).is_err());
        // A Boolean layer or a group can itself be a mask.
        let c = add(&mut e, "rectangle", [0.0, 0.0, 200.0, 200.0]);
        assert_eq!(e.toggle_mask(&format!("[{boolean},{c}]")).unwrap(), boolean);
        assert_eq!(e.hit_test(150.0, 150.0), 0);
        assert_eq!(e.hit_test(40.0, 40.0), c);
    }
}
