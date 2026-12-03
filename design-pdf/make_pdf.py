"""Assemble the TAK School design PDF from the captures in design-pdf/shots.

Run from the project folder:  python design-pdf/make_pdf.py
Re-capture pages first with the board view (page.html?board) if the site changes.
"""
import io, pathlib
import pymupdf
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
SHOTS = HERE / "shots"
OUT = HERE / "TAK-School-Website-Design.pdf"
SCALE = 0.5            # PDF points per pixel (1560 px wide board -> 780 pt page)
BG = (244, 244, 244)
COLS = [(143, 217, 31), (243, 175, 34), (143, 66, 192), (31, 97, 174), (242, 80, 55), (214, 27, 123)]

def font(size, bold=False):
    for name in (["arialbd.ttf"] if bold else ["arial.ttf"]):
        try: return ImageFont.truetype("C:/Windows/Fonts/" + name, size)
        except OSError: pass
    return ImageFont.load_default()

def board(items, number, title, subtitle):
    """items: list of (label, image). Lays them side by side on a grey board with a header."""
    pad, gap, head = 60, 90, 150
    w = max(1560, pad * 2 + sum(i.width for _, i in items) + gap * (len(items) - 1))
    h = head + max(i.height for _, i in items) + 60 + pad
    canvas = Image.new("RGB", (w, h), BG)
    d = ImageDraw.Draw(canvas)
    d.text((pad, 42), number, fill=(107, 107, 107), font=font(18, True))
    d.text((pad, 70), title, fill=(0, 0, 0), font=font(40, True))
    d.text((w - pad, 82), subtitle, fill=(107, 107, 107), font=font(18), anchor="ra")
    for k, c in enumerate(COLS):                     # brand stripe under the header
        d.rectangle([pad + k * 40, 128, pad + k * 40 + 32, 134], fill=c)
    x = (w - (sum(i.width for _, i in items) + gap * (len(items) - 1))) // 2
    for label, im in items:
        if label:
            d.text((x, head - 4), label, fill=(0, 0, 0), font=font(20, True))
        top = head + (34 if label else 0)
        d.rectangle([x - 1, top - 1, x + im.width, top + im.height], outline=(220, 220, 220))
        canvas.paste(im, (x, top))
        x += im.width + gap
    return canvas

def shot(name):
    return Image.open(SHOTS / f"{name}.png").convert("RGB")

pages = [("Cover", shot("00-cover")), ("Brand foundations", shot("00-brand")), ("Structure & motion", shot("00-structure"))]
desktop = [("index", "Home"), ("about", "About"), ("programs", "Internship Programs"), ("projects", "Student Projects"), ("blog", "Notes & Blogs"), ("contact", "Contact & Apply")]
n = 3
for key, title in desktop:
    pages.append((f"{title} - desktop", board([(None, shot(f"{key}-desktop"))], f"{n:02d} · DESKTOP 1440", title, "TAK School website design")))
    n += 1
mobile_groups = [[("index", "Home"), ("about", "About"), ("programs", "Programs")], [("projects", "Projects"), ("blog", "Notes"), ("contact", "Contact")]]
for g in mobile_groups:
    names = " · ".join(t for _, t in g)
    pages.append((f"Mobile - {names}", board([(t, shot(f"{k}-mobile")) for k, t in g], f"{n:02d} · MOBILE 390", names, "TAK School website design")))
    n += 1

doc = pymupdf.open()
toc = []
for i, (title, im) in enumerate(pages, 1):
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=86, optimize=True)
    page = doc.new_page(width=im.width * SCALE, height=im.height * SCALE)
    page.insert_image(page.rect, stream=buf.getvalue())
    toc.append([1, title, i])
doc.set_toc(toc)
doc.set_metadata({"title": "TAK School — Website Design", "author": "TAK School", "subject": "Website design: desktop and mobile"})
doc.save(OUT, garbage=4, deflate=True)
print(f"saved {OUT.name}: {len(pages)} pages, {OUT.stat().st_size / 1e6:.1f} MB")
