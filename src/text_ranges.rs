//! Styles for part of a text layer. `Shape::typography` is the base style and
//! each range overrides some of it, so readers that ignore ranges still show
//! the right words.
use super::*;

/// Overrides for the text between `start` and `end`, in UTF-16 code units.
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct TextRange {
    pub start: u32,
    pub end: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub font_weight: Option<u16>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub italic: Option<bool>,
    /// `none`, `underline` or `strikethrough`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub decoration: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub font_size: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub font_family: Option<String>,
    /// A solid `#rrggbb` color painted instead of the layer's fill, at the
    /// layer's fill opacity.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fill: Option<String>,
}

fn hex_color(value: &str) -> bool {
    value.len() == 7 && value.starts_with('#') && value[1..].bytes().all(|b| b.is_ascii_hexdigit())
}

impl TextRange {
    fn is_plain(&self) -> bool {
        *self
            == TextRange {
                start: self.start,
                end: self.end,
                ..Default::default()
            }
    }
}
/// A text style replaces every word's font settings but not its color.
pub fn keep_colors(ranges: &mut Vec<TextRange>) {
    for r in ranges.iter_mut() {
        *r = TextRange {
            start: r.start,
            end: r.end,
            fill: r.fill.take(),
            ..Default::default()
        };
    }
    ranges.retain(|r| !r.is_plain());
}
/// A color style replaces every word's color but not its font settings.
pub fn drop_colors(ranges: &mut Vec<TextRange>) {
    for r in ranges.iter_mut() {
        r.fill = None;
    }
    ranges.retain(|r| !r.is_plain());
}

pub fn validate(shape: &Shape) -> Result<(), String> {
    if shape.text_ranges.is_empty() {
        return Ok(());
    }
    if shape.kind != "text" || shape.text_ranges.len() > 5000 {
        return Err("Text ranges belong on text layers, at most 5000 each".into());
    }
    let mut end = 0;
    for r in &shape.text_ranges {
        if r.start < end
            || r.end <= r.start
            || r.font_weight.is_some_and(|w| !(100..=900).contains(&w))
            || r.font_size.is_some_and(|v| !(1.0..=512.0).contains(&v))
            || r.font_family
                .as_deref()
                .is_some_and(|f| !text_styles::valid_font_family(f))
            || r.fill.as_deref().is_some_and(|c| !hex_color(c))
            || r.decoration
                .as_deref()
                .is_some_and(|d| !["none", "underline", "strikethrough"].contains(&d))
        {
            return Err("Text ranges need valid styles, in order and without overlaps".into());
        }
        end = r.end;
    }
    Ok(())
}

/// Text can also change through variables and component properties. Ranges
/// past its end are dropped.
pub fn clamp(doc: &mut Document) {
    for shape in &mut doc.shapes {
        if shape.text_ranges.is_empty() {
            continue;
        }
        let length = shape.text.encode_utf16().count() as u32;
        shape.text_ranges.retain_mut(|r| {
            r.end = r.end.min(length);
            r.start < r.end
        });
    }
}

/// Keeps ranges on their words when an edit supplies new text but not new
/// ranges. The edit is the part between the common start and end.
pub fn follow_text(old: &Shape, new: &mut Shape) {
    if new.text == old.text || new.text_ranges.is_empty() || new.text_ranges != old.text_ranges {
        return;
    }
    let before: Vec<u16> = old.text.encode_utf16().collect();
    let after: Vec<u16> = new.text.encode_utf16().collect();
    let shortest = before.len().min(after.len());
    let mut prefix = (0..shortest).take_while(|&i| before[i] == after[i]).count();
    let mut suffix = (0..shortest - prefix)
        .take_while(|&i| before[before.len() - 1 - i] == after[after.len() - 1 - i])
        .count();
    // Letters shared by chance make the edit look like it starts or ends inside
    // a word: "two three" to "three" shares the first "t". Line it up with words.
    let gap = |c: u16| c == 0x20 || (9..=13).contains(&c);
    let starts_word = |i: usize| i == 0 || gap(before[i - 1]);
    if prefix + suffix == shortest {
        let longer = if before.len() > after.len() {
            &before
        } else {
            &after
        };
        let edited = longer.len() - shortest;
        let slide = (0..=prefix)
            .take_while(|&n| n == 0 || longer[prefix - n] == longer[prefix - n + edited])
            .find(|&n| starts_word(prefix - n));
        if let Some(n) = slide {
            prefix -= n;
            suffix += n;
        }
    } else {
        while !starts_word(prefix) {
            prefix -= 1;
        }
        while suffix > 0 && !gap(before[before.len() - suffix]) {
            suffix -= 1;
        }
    }
    let (from, to) = (prefix as u32, (before.len() - suffix) as u32);
    let end = (after.len() - suffix) as u32;
    let shift = |p: u32| p - to + end;
    new.text_ranges.retain_mut(|r| {
        r.start = if r.start >= to {
            shift(r.start)
        } else if r.start <= from {
            r.start
        } else {
            end
        };
        r.end = if r.end <= from {
            r.end
        } else if r.end >= to {
            shift(r.end)
        } else {
            from
        };
        r.start < r.end
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn text(e: &mut Editor, words: &str, ranges: serde_json::Value) -> u32 {
        let id = e.add("text", 0.0, 0.0).unwrap();
        let mut value = serde_json::to_value(shape(e, id)).unwrap();
        value["text"] = words.into();
        value["text_ranges"] = ranges;
        e.update(&value.to_string()).unwrap();
        id
    }
    fn shape(e: &Editor, id: u32) -> Shape {
        e.document
            .shapes
            .iter()
            .find(|s| s.id == id)
            .unwrap()
            .clone()
    }
    fn retype(e: &mut Editor, id: u32, words: &str) -> Vec<(u32, u32)> {
        let mut s = shape(e, id);
        s.text = words.into();
        e.update(&serde_json::to_string(&s).unwrap()).unwrap();
        shape(e, id)
            .text_ranges
            .iter()
            .map(|r| (r.start, r.end))
            .collect()
    }

    #[test]
    fn ranges_follow_their_words() {
        for (words, expected) in [
            ("oh one two three", vec![(7, 10)]),        // before
            ("one two three four", vec![(4, 7)]),       // after
            ("one twoo three", vec![(4, 7)]),           // typed straight after
            ("one two, three", vec![(4, 7)]),           // at the end
            ("one so two three", vec![(7, 10)]),        // at the start
            ("one six three", vec![(4, 7)]),            // replaced
            ("one three", vec![]),                      // removed
            ("\u{1F600} one two three", vec![(7, 10)]), // two code units
        ] {
            let mut e = Editor::new();
            let id = text(
                &mut e,
                "one two three",
                serde_json::json!([{"start":4,"end":7,"font_weight":700}]),
            );
            assert_eq!(retype(&mut e, id, words), expected, "{words}");
        }
    }

    #[test]
    fn invalid_ranges_are_refused_and_long_ones_are_clamped() {
        let mut e = Editor::new();
        let id = text(
            &mut e,
            "one",
            serde_json::json!([{"start":1,"end":90,"italic":true}]),
        );
        assert_eq!(shape(&e, id).text_ranges[0].end, 3);
        for bad in [
            serde_json::json!([{"start":2,"end":2}]),
            serde_json::json!([{"start":0,"end":2},{"start":1,"end":3}]),
            serde_json::json!([{"start":0,"end":2,"font_weight":50}]),
            serde_json::json!([{"start":0,"end":2,"decoration":"wavy"}]),
            serde_json::json!([{"start":0,"end":2,"font_size":0}]),
            serde_json::json!([{"start":0,"end":2,"font_family":"A\";}"}]),
            serde_json::json!([{"start":0,"end":2,"fill":"red"}]),
            serde_json::json!([{"start":0,"end":2,"fill":"#é1234"}]),
        ] {
            let mut value = serde_json::to_value(shape(&e, id)).unwrap();
            value["text_ranges"] = bad;
            assert!(e.update(&value.to_string()).is_err());
        }
    }

    #[test]
    fn styles_replace_only_what_they_set() {
        let words: Vec<TextRange> = serde_json::from_value(serde_json::json!([
            {"start":0,"end":2,"font_size":40,"fill":"#ff0000"},
            {"start":2,"end":3,"italic":true}
        ]))
        .unwrap();
        let mut colors = words.clone();
        keep_colors(&mut colors);
        assert_eq!(colors.len(), 1);
        assert_eq!(colors[0].fill.as_deref(), Some("#ff0000"));
        assert_eq!(colors[0].font_size, None);
        let mut fonts = words;
        drop_colors(&mut fonts);
        assert_eq!(fonts.len(), 2);
        assert!(fonts.iter().all(|r| r.fill.is_none()));
    }

    #[test]
    fn instances_inherit_ranges_until_their_text_changes() {
        let mut e = Editor::new();
        let frame = e.add("frame", 0.0, 0.0).unwrap();
        let id = text(
            &mut e,
            "one two",
            serde_json::json!([{"start":4,"end":7,"decoration":"underline"}]),
        );
        e.reparent_many(&format!("[{id}]"), frame).unwrap();
        e.create_component(frame).unwrap();
        let copy = e.create_instance(frame, 500.0, 0.0).unwrap();
        let label = e
            .document
            .shapes
            .iter()
            .find(|s| s.parent_id == copy)
            .unwrap()
            .id;
        assert_eq!(shape(&e, label).text_ranges.len(), 1);
        let mut styled = shape(&e, label);
        styled.text_ranges.clear();
        assert!(e.update(&serde_json::to_string(&styled).unwrap()).is_err());
        assert_eq!(retype(&mut e, label, "Hello"), vec![]);
        let mut main = shape(&e, id);
        main.text_ranges[0].start = 0;
        e.update(&serde_json::to_string(&main).unwrap()).unwrap();
        assert!(shape(&e, label).text_ranges.is_empty());
    }
}
