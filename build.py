"""Inject the shared header and footer into every page at the project root.

Edit src/partials/header.html or footer.html, then run:  python build.py
Safe to run again: it replaces whatever sits between the markers.
"""
import pathlib, re, time

VERSION = time.strftime("%Y%m%d%H%M")   # cache-buster so browsers fetch the latest styles.css / main.js

root = pathlib.Path(__file__).parent
parts = {name: (root / "src" / "partials" / f"{name}.html").read_text(encoding="utf-8").strip()
         for name in ("header", "footer")}

for page in sorted(root.glob("*.html")):
    html = page.read_text(encoding="utf-8")
    for name, body in parts.items():
        html = re.sub(rf"<!--@{name}-->.*?<!--/@{name}-->",
                      lambda m: f"<!--@{name}-->\n{body}\n<!--/@{name}-->", html, flags=re.S)
    html = re.sub(r'href="/?styles\.css(\?v=\d+)?"', f'href="/styles.css?v={VERSION}"', html)
    html = re.sub(r'src="/?main\.js(\?v=\d+)?"', f'src="/main.js?v={VERSION}"', html)
    page.write_text(html, encoding="utf-8")
    print("built", page.name)
