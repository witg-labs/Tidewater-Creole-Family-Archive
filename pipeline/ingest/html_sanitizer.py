"""
Allowlist HTML sanitizer for preserved archival record HTML (clean_html).

Uses Python's standard library html.parser (bleach/nh3 are not installed in the
target environment) to enforce a strict element, attribute, and URL-scheme
allowlist at ingest time.
"""

from html import escape
from html.parser import HTMLParser
import re
from typing import Dict, FrozenSet, List, Optional, Tuple


# Elements whose tags AND inner content must be completely stripped.
STRIP_CONTENT_ELEMENTS: FrozenSet[str] = frozenset({
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "form",
    "noscript",
    "noembed",
    "noframes",
    "template",
    "svg",
    "math",
    "head",
    "title",
})

# HTML void elements that never have a closing tag.
VOID_ELEMENTS: FrozenSet[str] = frozenset({
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "param",
    "source",
    "track",
    "wbr",
})

# Conservative allowlist of archival document HTML tags.
ALLOWED_TAGS: FrozenSet[str] = frozenset({
    "a",
    "abbr",
    "acronym",
    "address",
    "article",
    "aside",
    "b",
    "bdi",
    "bdo",
    "big",
    "blockquote",
    "br",
    "caption",
    "center",
    "cite",
    "code",
    "col",
    "colgroup",
    "data",
    "dd",
    "del",
    "details",
    "dfn",
    "div",
    "dl",
    "dt",
    "em",
    "figcaption",
    "figure",
    "font",
    "footer",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "header",
    "hr",
    "i",
    "img",
    "ins",
    "kbd",
    "li",
    "main",
    "mark",
    "nav",
    "ol",
    "p",
    "pre",
    "q",
    "rp",
    "rt",
    "ruby",
    "s",
    "samp",
    "section",
    "small",
    "span",
    "strike",
    "strong",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "time",
    "tr",
    "tt",
    "u",
    "ul",
    "var",
    "wbr",
})

# Global safe attributes permitted on any allowlisted element.
GLOBAL_ALLOWED_ATTRS: FrozenSet[str] = frozenset({
    "class",
    "dir",
    "id",
    "lang",
    "title",
})

# Element-specific allowed attributes.
TAG_ALLOWED_ATTRS: Dict[str, FrozenSet[str]] = {
    "a": frozenset({"href", "name", "rel", "target"}),
    "blockquote": frozenset({"cite"}),
    "col": frozenset({"span", "width"}),
    "colgroup": frozenset({"span", "width"}),
    "del": frozenset({"cite", "datetime"}),
    "div": frozenset({"align"}),
    "font": frozenset({"color", "face", "size"}),
    "h1": frozenset({"align"}),
    "h2": frozenset({"align"}),
    "h3": frozenset({"align"}),
    "h4": frozenset({"align"}),
    "h5": frozenset({"align"}),
    "h6": frozenset({"align"}),
    "img": frozenset({"alt", "border", "height", "src", "width"}),
    "ins": frozenset({"cite", "datetime"}),
    "ol": frozenset({"reversed", "start", "type"}),
    "p": frozenset({"align"}),
    "q": frozenset({"cite"}),
    "table": frozenset({"align", "border", "cellpadding", "cellspacing", "height", "summary", "width"}),
    "tbody": frozenset({"align", "valign"}),
    "td": frozenset({"align", "colspan", "headers", "height", "nowrap", "rowspan", "scope", "valign", "width"}),
    "tfoot": frozenset({"align", "valign"}),
    "th": frozenset({"align", "colspan", "headers", "height", "nowrap", "rowspan", "scope", "valign", "width"}),
    "thead": frozenset({"align", "valign"}),
    "time": frozenset({"datetime"}),
    "tr": frozenset({"align", "valign"}),
}

URL_ATTRS: FrozenSet[str] = frozenset({"href", "src", "cite"})
ALLOWED_URL_SCHEMES: FrozenSet[str] = frozenset({"http", "https", "mailto"})

# Matches C0 controls, DEL, and whitespace that browsers strip before URL scheme parsing.
_URL_STRIP_RE = re.compile(r"[\x00-\x20\x7f]+")
_SCHEME_RE = re.compile(r"^([a-zA-Z][a-zA-Z0-9+.-]*):")


def is_safe_url(value: Optional[str]) -> bool:
    """Return True if value is a safe relative URL or uses an allowlisted scheme."""
    if value is None:
        return False
    normalized = _URL_STRIP_RE.sub("", value)
    if not normalized:
        return True
    # Relative paths and fragments (no scheme before /, ?, #) are safe.
    head = re.split(r"[/?#]", normalized, maxsplit=1)[0]
    match = _SCHEME_RE.match(head)
    if not match:
        return True
    return match.group(1).lower() in ALLOWED_URL_SCHEMES


class _AllowlistHTMLSanitizer(HTMLParser):
    """Streaming allowlist HTML sanitizer built on stdlib html.parser."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.out: List[str] = []
        self.skip_stack: List[str] = []

    def _in_skipped_element(self) -> bool:
        return bool(self.skip_stack)

    def _sanitize_attrs(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> List[Tuple[str, str]]:
        allowed_for_tag = GLOBAL_ALLOWED_ATTRS | TAG_ALLOWED_ATTRS.get(tag, frozenset())
        cleaned: List[Tuple[str, str]] = []
        seen = set()

        for raw_name, raw_val in attrs:
            if not raw_name:
                continue
            name = raw_name.strip().lower()
            # Explicitly reject all inline event handlers and non-allowlisted attributes.
            if name.startswith("on") or name not in allowed_for_tag or name in seen:
                continue
            val = "" if raw_val is None else raw_val
            if name in URL_ATTRS and not is_safe_url(val):
                continue
            seen.add(name)
            cleaned.append((name, val))
        return cleaned

    def _format_attrs(self, attrs: List[Tuple[str, str]]) -> str:
        if not attrs:
            return ""
        parts = [f'{name}="{escape(val, quote=True)}"' for name, val in attrs]
        return " " + " ".join(parts)

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        if t in STRIP_CONTENT_ELEMENTS:
            if t not in VOID_ELEMENTS:
                self.skip_stack.append(t)
            return
        if self._in_skipped_element() or t not in ALLOWED_TAGS:
            return
        safe_attrs = self._sanitize_attrs(t, attrs)
        self.out.append(f"<{t}{self._format_attrs(safe_attrs)}>")

    def handle_startendtag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        if t in STRIP_CONTENT_ELEMENTS or self._in_skipped_element() or t not in ALLOWED_TAGS:
            return
        safe_attrs = self._sanitize_attrs(t, attrs)
        suffix = " />" if t in VOID_ELEMENTS else f"></{t}>"
        self.out.append(f"<{t}{self._format_attrs(safe_attrs)}{suffix}")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if self.skip_stack:
            if t in self.skip_stack:
                idx = len(self.skip_stack) - 1 - self.skip_stack[::-1].index(t)
                del self.skip_stack[idx:]
            return
        if t in ALLOWED_TAGS and t not in VOID_ELEMENTS:
            self.out.append(f"</{t}>")

    def handle_data(self, data: str) -> None:
        if not self._in_skipped_element() and data:
            self.out.append(escape(data, quote=False))

    def handle_comment(self, data: str) -> None:
        # Strip HTML comments to prevent conditional-comment or parser-differential payloads.
        return

    def handle_decl(self, decl: str) -> None:
        return

    def handle_pi(self, data: str) -> None:
        return


def sanitize_html(raw_html: Optional[str]) -> str:
    """
    Sanitize archival HTML using a conservative element/attribute/URL allowlist.

    Strips script, style, iframe, object, embed, form (and their content),
    all on* event handler attributes, and unsafe URL schemes such as javascript:.
    """
    if not raw_html:
        return ""
    parser = _AllowlistHTMLSanitizer()
    parser.feed(raw_html)
    parser.close()
    return "".join(parser.out)
