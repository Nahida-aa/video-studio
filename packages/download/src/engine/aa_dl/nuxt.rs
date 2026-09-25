//! Nuxt SSR 的 `window.__NUXT__` 函数参数简写还原。
//!
//! 生产环境会把重复的字符串/数字抽成 IIFE 形参, 产物是 JS 而不是合法 JSON:
//!
//! ```text
//! window.__NUXT__=(function(a,b,...dk){return {layout:"default",data:[...]}}(实参,实参,...))
//! ```
//!
//! 对象里 `{video_id:i}` 的 `i` 是形参, 真实值在末尾实参列表按位置对应。这里把
//! 三段 (函数体 / 形参表 / 实参列表) 切开, 剩下的还原交给 [`resolve_token`]。
//!
//! 本模块只认 "JSON 文本 + IIFE 包装" 这种形态, 不含任何站点知识——换一个 Nuxt
//! SSR 站点可直接复用。

use anyhow::anyhow;

/// 提取 SSR 函数参数简写: 函数体 + 形参表 + 实参列表。
///
/// 结构: `(function(a,b,...){return {...}}(实参...))`; 实参与形参按位置对应。
/// 末位实参后若没有括号调用 (如 `})()`), 实参表按空处理。
pub(super) fn parse_nuxt_params_args(html: &str) -> anyhow::Result<(&str, Vec<&str>, Vec<&str>)> {
    let head = html
        .find("__NUXT__=(function(")
        .ok_or_else(|| anyhow!("页面里没有 __NUXT__ 函数 (非 SSR 页或结构已变)"))?;
    let rest = &html[head + "__NUXT__=(function(".len()..];

    let params_end = rest
        .find("){")
        .ok_or_else(|| anyhow!("__NUXT__ 形参表未闭合"))?;
    let params = params_tokens(&rest[..params_end]);

    let body_open = params_end + 1; // '{'
    let body_end = scan_braces(&rest[body_open..])
        .ok_or_else(|| anyhow!("__NUXT__ 函数体未闭合"))?
        + body_open;
    let body = &rest[body_open..=body_end];

    // 函数体 `}` 后紧跟 `(实参...)` (IIFE: `(function(){...}(args))`)
    let args_open = body_end + 1;
    if !rest[args_open..].starts_with('(') {
        return Ok((body, params, Vec::new()));
    }
    let args_close = scan_parens(&rest[args_open..])
        .ok_or_else(|| anyhow!("__NUXT__ 实参列表未闭合"))?
        + args_open;
    let args_txt = &rest[args_open + 1..args_close];

    Ok((body, params, split_top(args_txt)))
}

/// 还原形参/字面量: `i` → 对应实参值; `"58"` → 解码; `30` → 原样。
pub(super) fn resolve_token(v: &str, params: &[&str], args: &[&str]) -> String {
    if let Some(arg) = params.iter().position(|&p| p == v).and_then(|p| args.get(p)) {
        return decode_json_scalar(arg);
    }
    if v.trim_start().starts_with('"') {
        return decode_json_scalar(v);
    }
    v.to_string()
}

/// 平衡扫描 `{...}` 的闭合位置 (处理字符串/转义/嵌套)。从 `{` 开始。
pub(super) fn scan_braces(s: &str) -> Option<usize> {
    let mut depth = 0usize;
    let mut in_str = false;
    let mut esc = false;
    for (i, c) in s.char_indices() {
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth == 0 {
                    return Some(i);
                }
            }
            _ => {}
        }
    }
    None
}

/// 取 `key:` 后到下一个顶层逗号/右花括号的裸值 (字符串内逗号受保护)。
pub(super) fn raw_field<'a>(block: &'a str, key: &str) -> Option<&'a str> {
    let needle = format!("{key}:");
    let start = block.find(&needle)? + needle.len();
    let mut in_str = false;
    let mut esc = false;
    for (i, c) in block[start..].char_indices() {
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            ',' | '}' => return Some(&block[start..start + i]),
            _ => {}
        }
    }
    Some(&block[start..])
}

/// 形参表 `a,b,c...` 切成 token。
fn params_tokens(s: &str) -> Vec<&str> {
    s.split(',')
        .map(str::trim)
        .filter(|t| !t.is_empty())
        .collect()
}

/// 解码 JSON 标量文本 (字符串还原转义, 数字/布尔/null 原样)。
fn decode_json_scalar(s: &str) -> String {
    let t = s.trim();
    if t.starts_with('"') {
        serde_json::from_str::<String>(t).unwrap_or_else(|_| t.to_string())
    } else {
        t.to_string()
    }
}

/// 平衡扫描 `(...)` 的闭合位置 (处理字符串/转义/嵌套数组)。
fn scan_parens(s: &str) -> Option<usize> {
    let mut depth = 0usize;
    let mut in_str = false;
    let mut esc = false;
    for (i, c) in s.char_indices() {
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            '(' | '[' => depth += 1,
            ')' | ']' => {
                depth -= 1;
                if depth == 0 {
                    return Some(i);
                }
            }
            _ => {}
        }
    }
    None
}

/// 顶层逗号切分 (保护字符串与括号嵌套)。
fn split_top(s: &str) -> Vec<&str> {
    let mut parts = Vec::new();
    let mut depth = 0usize;
    let mut in_str = false;
    let mut esc = false;
    let mut cur = 0usize;
    for (i, c) in s.char_indices() {
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
            continue;
        }
        match c {
            '"' => in_str = true,
            '(' | '[' | '{' => depth += 1,
            ')' | ']' | '}' => depth -= 1,
            ',' if depth == 0 => {
                parts.push(&s[cur..i]);
                cur = i + 1;
            }
            _ => {}
        }
    }
    if cur < s.len() {
        parts.push(&s[cur..]);
    }
    parts
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 最小 IIFE: 两个形参两个实参, 括号可手工核对。
    const MINI: &str = r#"<script>window.__NUXT__=(function(a,b){return {x:a,y:b}}("s1","s2"))</script>"#;

    #[test]
    fn splits_body_params_and_args() {
        let (body, params, args) = parse_nuxt_params_args(MINI).unwrap();
        assert_eq!(body, r#"{return {x:a,y:b}}"#);
        assert_eq!(params, vec!["a", "b"]);
        assert_eq!(args, vec![r#""s1""#, r#""s2""#]);
    }

    #[test]
    fn resolves_params_and_literals() {
        let params = vec!["a", "b"];
        let args = vec![r#""194627""#, r#""依娜和恰恰""#];
        assert_eq!(resolve_token("a", &params, &args), "194627");
        assert_eq!(resolve_token("b", &params, &args), "依娜和恰恰");
        // 字面量直给: 字符串解码, 数字原样
        assert_eq!(resolve_token(r#""x\u002Fy""#, &params, &args), "x/y");
        assert_eq!(resolve_token("267", &params, &args), "267");
        // 未知标识符原样返回, 不猜
        assert_eq!(resolve_token("zzz", &params, &args), "zzz");
    }

    #[test]
    fn scans_braces_past_strings_and_nesting() {
        // 花括号藏在字符串里不能算嵌套; 右花括号后跟内容
        assert_eq!(scan_braces(r#"{a:"{}"}"#), Some(7));
        assert_eq!(scan_braces(r#"{a:{b:1}}"#), Some(8));
        assert_eq!(scan_braces(r#"{a:"\}""#), None);
    }

    #[test]
    fn raw_field_ends_at_top_level_delimiter() {
        let block = r#"id:i,name:"逗号,在里面",duration:k"#;
        assert_eq!(raw_field(block, "id"), Some("i"));
        assert_eq!(raw_field(block, "name"), Some(r#""逗号,在里面""#));
        assert_eq!(raw_field(block, "duration"), Some("k"));
        assert_eq!(raw_field(block, "missing"), None);
    }

    #[test]
    fn splits_top_level_commas_only() {
        assert_eq!(split_top(r#""a","b""#), vec![r#""a""#, r#""b""#]);
        assert_eq!(split_top("[1,2],3"), vec!["[1,2]", "3"]);
        assert_eq!(split_top(r#""x,y",[3,4]"#), vec![r#""x,y""#, "[3,4]"]);
    }

    #[test]
    fn errors_without_nuxt_marker() {
        assert!(parse_nuxt_params_args("<html></html>").is_err());
    }
}
