"""Build the TAK School home page design PDF from the captures in design-pdf/home.

Re-capture first if the home page changes (board view freezes scroll effects):
  node <shoot.mjs> --url "http://localhost:5510/index.html?board" --w 1440 --h 900 --out design-pdf/home/index-desktop.png --no-tiles
  node <shoot.mjs> --url "http://localhost:5510/index.html?board" --w 390  --h 844 --out design-pdf/home/index-mobile.png  --no-tiles
Then run from the project folder:  python design-pdf/make_home_pdf.py
"""
import io, pathlib, datetime

from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
SRC = HERE / "home"
OUT = HERE / "TAK-School-Home-Page.pdf"
SCALE = 0.5
BG = (244, 244, 244)
COLS = [(143, 217, 31), (243, 175, 34), (143, 66, 192), (31, 97, 174), (242, 80, 55), (214, 27, 123)]
TASA = pathlib.Path(__file__).parents[1] / "site" / "assets" / "fonts" / "TASAOrbiter-VF.ttf"

def font(size, bold=False):
    try:
        f = ImageFont.truetype(str(TASA), size)
        try: f.set_variation_by_axes([700 if bold else 400])
        except Exception: pass
        return f
    except OSError:
        return ImageFont.truetype("C:/Windows/Fonts/" + ("arialbd.ttf" if bold else "arial.ttf"), size)

# section tops measured in the board view (top, name, note)
DESKTOP = [
    (0, "Hero", "“Tak School. Do Too.” The photo pill cycles four photos and grows to full screen as you scroll."),
    (900, "Learn by doing", "Brand cards float in from depth around the centre line as you scroll."),
    (1800, "What is Tak School?", "The statement lights up word by word while scrolling."),
    (2427, "Choose Your Internship", "Marketing and Creative, with the skills each one covers."),
    (3315, "Why Learn at Tak School?", "Pinned section: one reason per scroll step, the photo and number roll with it."),
    (4215, "How It Works", "Five glass steps, tilted in turn over a soft brand glow."),
    (5067, "Powered by Takees", "Three panels that slide sideways as you scroll down."),
    (5827, "Common Questions", "Answers open and close; the first one is shown open."),
    (6389, "Footer", "Closing call to action over a drifting brand-colour glow, links incl. the Takees family sites."),
]
MOBILE_TOPS = [0, 900, 1744, 2304, 3635, 4479, 5923, 7075, 7712, 9138]   # measured on the 390 px board

def header(canvas, number, title, subtitle, pad=70):
    d = ImageDraw.Draw(canvas)
    d.text((pad, 46), number, fill=(107, 107, 107), font=font(20, True))
    d.text((pad, 74), title, fill=(0, 0, 0), font=font(46, True))
    d.text((canvas.width - pad, 92), subtitle, fill=(107, 107, 107), font=font(20), anchor="ra")
    for k, c in enumerate(COLS):
        d.rectangle([pad + k * 44, 142, pad + k * 44 + 36, 149], fill=c)
    return d

def framed(canvas, im, x, y):
    d = ImageDraw.Draw(canvas)
    d.rectangle([x - 1, y - 1, x + im.width, y + im.height], outline=(214, 214, 214))
    canvas.paste(im, (x, y))

def wrap(d, text, f, width):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if d.textlength(t, font=f) <= width: cur = t
        else: lines.append(cur); cur = w
    lines.append(cur)
    return lines

desk = Image.open(SRC / "index-desktop.png").convert("RGB")
mob = Image.open(SRC / "index-mobile.png").convert("RGB")
pages = []

# 1 cover
W, H = 1600, 1000
cv = Image.new("RGB", (W, H), (0, 0, 0))
d = ImageDraw.Draw(cv)
d.text((100, 110), "TAK SCHOOL", fill=(150, 150, 150), font=font(24, True))
d.text((100, 330), "Home page", fill=(255, 255, 255), font=font(150, True))
d.text((100, 500), "Website design · desktop 1440 and mobile 390", fill=(179, 179, 179), font=font(34))
for k, c in enumerate(COLS):
    d.rounded_rectangle([100 + k * 110, 600, 100 + k * 110 + 96, 616], radius=8, fill=c)
d.text((100, 880), "A live agency internship program powered by Takees Marketing.", fill=(140, 140, 140), font=font(24))
d.text((W - 100, 880), datetime.date.today().strftime("%d %B %Y"), fill=(140, 140, 140), font=font(24), anchor="ra")
thumb = desk.resize((300, round(desk.height * 300 / desk.width)))
thumb = thumb.crop((0, 0, 300, min(thumb.height, 760)))
cv.paste(thumb, (W - 100 - 300, 110))
pages.append(("Cover", cv))

# 2 overview: whole page, desktop + mobile side by side
ov_h = 1900
dk = desk.resize((round(desk.width * ov_h / desk.height), ov_h))
mb = mob.resize((round(mob.width * ov_h / mob.height), ov_h))
W = max(1600, 70 * 2 + dk.width + 120 + mb.width)
cv = Image.new("RGB", (W, 200 + ov_h + 110), BG)
header(cv, "01 · OVERVIEW", "The whole home page", "Desktop 1440 · Mobile 390")
x0 = (W - (dk.width + 120 + mb.width)) // 2
d = ImageDraw.Draw(cv)
d.text((x0, 172), "Desktop", fill=(0, 0, 0), font=font(22, True))
framed(cv, dk, x0, 210)
d.text((x0 + dk.width + 120, 172), "Mobile", fill=(0, 0, 0), font=font(22, True))
framed(cv, mb, x0 + dk.width + 120, 210)
pages.append(("Overview", cv))

# 3.. desktop sections, one per page, with a note on the motion
ends = [t for t, _, _ in DESKTOP[1:]] + [desk.height]
for i, ((top, name, note), end) in enumerate(zip(DESKTOP, ends), 2):
    sl = desk.crop((0, top, desk.width, min(end, desk.height)))
    W = 1440 + 140
    cv = Image.new("RGB", (W, 200 + sl.height + 150), BG)
    header(cv, f"{i:02d} · DESKTOP 1440", name, "TAK School · Home page")
    framed(cv, sl, 70, 200)
    d = ImageDraw.Draw(cv)
    d.text((70, 200 + sl.height + 40), "Motion", fill=(0, 0, 0), font=font(20, True))
    d.text((170, 200 + sl.height + 40), note, fill=(90, 90, 90), font=font(20))
    pages.append((f"Desktop - {name}", cv))

# mobile: three sections per page, side by side
k = mob.height / MOBILE_TOPS[-1]
groups = [(0, 3), (3, 6), (6, 9)]
n = len(pages) + 1
for a, b in groups:
    parts = []
    for j in range(a, b):
        t, e = round(MOBILE_TOPS[j] * k), round(MOBILE_TOPS[j + 1] * k)
        parts.append((DESKTOP[j][1], mob.crop((0, t, mob.width, min(e - (16 if j < 8 else 0), mob.height)))))
    gap = 110
    W = max(1580, 140 + sum(p.width for _, p in parts) + gap * (len(parts) - 1))
    cv = Image.new("RGB", (W, 200 + 44 + max(p.height for _, p in parts) + 90), BG)
    names = " · ".join(nm for nm, _ in parts)
    header(cv, f"{n:02d} · MOBILE 390", names, "TAK School · Home page")
    d = ImageDraw.Draw(cv)
    x = (W - (sum(p.width for _, p in parts) + gap * (len(parts) - 1))) // 2
    for nm, p in parts:
        d.text((x, 196), nm, fill=(0, 0, 0), font=font(20, True))
        framed(cv, p, x, 236)
        x += p.width + gap
    pages.append((f"Mobile - {names}", cv))
    n += 1

# Pillow writes the PDF (each page sized to its board, 144 px per inch = 0.5 pt per px)
ims = [im for _, im in pages]
ims[0].save(OUT, "PDF", save_all=True, append_images=ims[1:], resolution=144, quality=88,
            title="TAK School — Home Page Design", author="TAK School", subject="Home page design: desktop and mobile")
PREVIEW = HERE / "home" / "preview"
PREVIEW.mkdir(exist_ok=True)
for i, (_, im) in enumerate(pages, 1):
    im.resize((im.width // 4, im.height // 4)).save(PREVIEW / f"page-{i:02d}.png")
print(f"saved {OUT.name}: {len(pages)} pages, {OUT.stat().st_size / 1e6:.1f} MB")
