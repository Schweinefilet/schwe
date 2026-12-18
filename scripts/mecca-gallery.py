"""Local review of browser captures. Run after mecca-studies.sh and mecca-review.sh."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageStat

root = Path("review/mecca")
html = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mecca · schwe photographic studies</title>
<style>
body{margin:3vw;background:#181919;color:#ede8db;font:15px/1.5 system-ui}
h1,h2{font:normal 2.1em/1.2 Georgia;margin:1.4em 0 .45em}h1{font-size:3em}
a{color:inherit;text-decoration-color:#93876e}nav a{margin-right:1em}
section{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:1.2vw}
figure{margin:0}img{width:100%;display:block;background:#121313}
figcaption{padding:.45em 0 1em;color:#d0c7b2}small{font:14px system-ui}
@media(max-width:760px){section{grid-template-columns:1fr}}
</style><h1>Mecca · schwe</h1><p>Architectural studies and final frames. Select a frame to inspect it at capture size.</p>''']
links = []


def group(key, title, paths, columns=2, size=(560, 350)):
    files = [root / f"{path}.jpg" for path in paths]
    files = [p for p in files if p.exists()]
    if not files:
        return
    links.append(f'<a href="#{key}">{title}</a>')
    html.append(f'<h2 id="{key}">{title} &nbsp;<small><a href="{key}.jpg">Contact sheet</a></small></h2>'
                f'<section style="--cols:{columns}">')
    w, h = size
    rows = (len(files) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * w, rows * (h + 23)), "#181919")
    pen = ImageDraw.Draw(sheet)
    for i, file in enumerate(files):
        path = file.relative_to(root)
        label = " / ".join(path.with_suffix("").parts)
        html.append(f'<figure><a href="{path}"><img loading="lazy" alt="{label}" src="{path}"></a>'
                    f'<figcaption>{label}</figcaption></figure>')
        with Image.open(file) as im:
            im.thumbnail(size, Image.Resampling.LANCZOS)
            x, y = i % columns * w, i // columns * (h + 23)
            sheet.paste(im, (x + (w - im.width)//2, y + (h - im.height)//2))
            pen.text((x + 6, y + h + 4), label, fill="#ede8db")
    sheet.save(root / f"{key}.jpg", quality=92)
    html.append('</section>')


times = "sunrise morning noon afternoon golden sunset twilight night overcast rain night-rain fog summer summer-golden".split()
group("day", "Light and weather", [f"final/{t}" for t in times])
group("phone", "Portrait · lite", [f"final/{t}-phone" for t in times], 5, (220, 476))
group("details", "Inspection cameras", [f"close/{t}-{p}" for p in ("court", "clock", "galleries", "valley") for t in ("noon", "night")])
group("studio", "Studio", [f"final/{t}-studio{s}" for s in ("", "-phone") for t in ("noon", "night")])
group("layout", "Framing", sorted(str(p.relative_to(root).with_suffix("")) for p in (root / "final").glob("*.jpg")
                                   if p.stem.split("-")[-1] in ("ultrawide", "laptop", "tablet", "narrow", "landscape", "forecast")))
for name, letters, title, size in (("studies-wide", "ABCDEFGH", "First bearings", (440, 275)),
                                   ("studies-phone", "PQ", "Portrait studies", (230, 498))):
    group(name, title, [f"studies/{t}-{c}" for c in letters for t in ("noon", "golden", "night")], 3, size)
group("refinements", "Noon refinements", [f"round/noon-{c}" for c in "JKLMRSTUVWXY"], 3, (440, 275))
group("third", "Third round: whole tower, ridges over the hotels", [f"round3/{t}-{c}" for c in ("B1", "B2", "B3", "B4", "F") for t in ("noon", "golden", "night")], 3, (440, 275))
group("third-phone", "Third round, portrait", [f"round3/{t}-{c}" for c in ("P0", "P1", "P2", "P3", "P4") for t in ("noon", "golden", "night")], 3, (230, 498))
for city in ("new-york", "london", "paris", "tokyo", "sydney"):
    frames = []
    for shot in ("noon", "night", "rain"):
        pair = [f"{v}/{city}/{shot}" for v in ("before", "after")]
        frames.extend(pair)
        if all((root / f"{p}.jpg").exists() for p in pair):
            a, b = (Image.open(root / f"{p}.jpg").crop((0, 110, 1440, 775)) for p in pair)
            print(city, shot, 'central RGB RMS', *(round(r, 3) for r in ImageStat.Stat(ImageChops.difference(a, b)).rms))
    group(city, city.replace("-", " ").title(), frames)
html.insert(1, "<nav>" + "".join(links) + "</nav>")
(root / "index.html").write_text("\n".join(html) + "</html>\n", encoding="utf-8")
