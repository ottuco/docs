#!/usr/bin/env python3
"""Turn an authored SVG into a single inline-ready, theme-aware SVG.

Ottu docs diagrams render *inline* (in the page DOM, via the <Diagram> React
component) so they inherit the site's Poppins font and switch light/dark
instantly with the page — one file, no `<img>`, no drift. Because several
diagrams can share one page (one DOM, one id/CSS namespace), an inline SVG must
be **scoped** and its ids made **unique**. This script does that mechanically:

  1. Adds a root scope class  ``ottu-dgm--<slug>``.
  2. Suffixes every id (``arrow`` → ``arrow-<slug>``, ``diagram-title`` →
     ``diagram-title-<slug>`` …) and rewrites every reference to it
     (``url(#…)``, ``href``/``xlink:href``, ``aria-labelledby``).
  3. Scopes every CSS selector in <style> under the root class.

Colours need no dark-theme step: every rule uses the site's colour variables
(``var(--ottu-text)``, ``var(--ottu-bg-surface)`` …, defined in
src/css/colors.css with light values in :root and dark values under
html[data-theme="dark"]). An inline SVG sits in the page DOM, so it inherits
those variables and follows the theme by itself. The script warns about any
literal colour (hex, rgb(), hsl(), a named colour) left in the <style> block or
in a fill/stroke attribute, because a literal cannot follow the theme.

Author a normal SVG (Poppins, classes coloured with var(--ottu-...), a single ``<marker id="arrow">``
with ``class="arrow-head"`` — see references/svg-conventions.md), then run:

    python inline-svg.py <authored-light.svg> <slug>   [> out.svg]

Output goes to stdout (or pass a third arg as the output path). Drop the result
into a ``src/diagrams/<Name>.tsx`` module and render it with <Diagram>.
"""

from __future__ import annotations

import re
import sys
import xml.dom.minidom as minidom
from pathlib import Path

# A literal colour in a declaration or attribute: it would not follow the theme.
# `none`, `transparent`, `currentColor` and `var(...)` are fine.
LITERAL_COLOUR_RE = re.compile(
    r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|"
    r"\b(?:white|black|red|green|blue|orange|grey|gray)\b"
)
COLOUR_DECL_RE = re.compile(r"\b(?:fill|stroke|color|stop-color|flood-color)\s*:\s*([^;}]+)")
COLOUR_ATTR_RE = re.compile(r'\b(?:fill|stroke|color|stop-color|flood-color)="([^"]+)"')

STYLE_RE = re.compile(r"(<style[^>]*>)(.*?)(</style>)", re.DOTALL)
RULE_RE = re.compile(r"^(\s*)\.([\w-]+)(\s*\{.*\})\s*$")
ID_DEF_RE = re.compile(r'\bid="([^"]+)"')
ROOT_SVG_RE = re.compile(r"<svg\b[^>]*?>", re.DOTALL)


def uniquify_ids(svg: str, slug: str) -> str:
    ids = set(ID_DEF_RE.findall(svg))
    for old in sorted(ids, key=len, reverse=True):  # longest first, avoid partial hits
        new = f"{old}-{slug}"
        svg = re.sub(rf'\bid="{re.escape(old)}"', f'id="{new}"', svg)
        svg = svg.replace(f"url(#{old})", f"url(#{new})")
        svg = re.sub(rf'((?:xlink:)?href=")#{re.escape(old)}(")', rf"\1#{new}\2", svg)

    def fix_labelledby(m: re.Match) -> str:
        toks = [f"{t}-{slug}" if t in ids else t for t in m.group(1).split()]
        return f'aria-labelledby="{" ".join(toks)}"'

    return re.sub(r'aria-labelledby="([^"]+)"', fix_labelledby, svg)


def add_scope_class(svg: str, scope: str) -> str:
    def repl(m: re.Match) -> str:
        tag = m.group(0)
        cm = re.search(r'\bclass="([^"]*)"', tag)
        if cm:
            return tag.replace(cm.group(0), f'class="{cm.group(1)} {scope}"')
        return tag[:-1] + f' class="{scope}"' + tag[-1]

    return ROOT_SVG_RE.sub(repl, svg, count=1)


def scope_style(inner: str, scope: str) -> tuple[str, list[str]]:
    """Return (rescoped style inner, rules that set a literal colour)."""
    lines: list[str] = []
    literal: list[str] = []
    for line in inner.splitlines():
        m = RULE_RE.match(line)
        if not m:
            lines.append(line)
            continue
        indent, name, body = m.groups()
        lines.append(f"{indent}.{scope} .{name}{body}")
        if any(LITERAL_COLOUR_RE.search(v) for v in COLOUR_DECL_RE.findall(body)):
            literal.append(f".{name}")
    return "\n".join(lines), literal


def literal_colour_attrs(svg: str) -> list[str]:
    """fill/stroke/... attributes in the markup that hold a literal colour."""
    return sorted({v for v in COLOUR_ATTR_RE.findall(svg) if LITERAL_COLOUR_RE.search(v)})


def main(argv: list[str]) -> int:
    if not (3 <= len(argv) <= 4):
        print(__doc__)
        return 2
    src = Path(argv[1])
    slug = argv[2]
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
        print(f"error: slug must be kebab-case (got {slug!r})", file=sys.stderr)
        return 1
    if not src.is_file():
        print(f"error: input not found: {src}", file=sys.stderr)
        return 1

    scope = f"ottu-dgm--{slug}"
    svg = src.read_text(encoding="utf-8")

    if re.search(r"['\"]inter['\"]", svg, re.I):
        print("⚠ input uses the Inter font — switch it to Poppins before inlining.",
              file=sys.stderr)

    svg = uniquify_ids(svg, slug)
    svg = add_scope_class(svg, scope)

    m = STYLE_RE.search(svg)
    if not m:
        print("error: no <style> block found.", file=sys.stderr)
        return 1
    new_style, literal_rules = scope_style(m.group(2), scope)
    svg = svg[:m.start()] + m.group(1) + new_style + m.group(3) + svg[m.end():]

    literal_attrs = literal_colour_attrs(svg)
    if literal_rules or literal_attrs:
        where = ", ".join(literal_rules + [f'attribute value "{v}"' for v in literal_attrs])
        print(
            f"⚠ literal colour in: {where}\n"
            "  A literal keeps the same colour in light and dark mode. Use the colour "
            "variable for the job instead (var(--ottu-...), see references/design-tokens.md).",
            file=sys.stderr,
        )

    try:
        minidom.parseString(svg)
    except Exception as e:
        print(f"⚠ output is NOT well-formed XML: {e}\n"
              f"  Most common cause: a '--' (double hyphen) inside an XML comment in the "
              f"source SVG (illegal in XML). Fix the source's comments and re-run.",
              file=sys.stderr)

    if len(argv) == 4:
        Path(argv[3]).write_text(svg, encoding="utf-8")
        print(f"✓ wrote {argv[3]}  (scope=.{scope})", file=sys.stderr)
    else:
        sys.stdout.write(svg)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
