"""Hong Kong's local gallery: review/hong-kong/index.html. Run after hong-kong-studies.sh and hong-kong-review.sh.

It sets the captures beside Wikimedia Commons photographs (review/hong-kong/ref/, listed in docs/hong-kong/reference.md), so it is
for looking at here and is never published: review/ is ignored by Git."""
import html as text
import json
import re
from pathlib import Path

root = Path("review/hong-kong")
register = Path("docs/hong-kong/reference.md").read_text(encoding="utf-8")
# The register's rows: | file | [title](page) | author | licence | what it informs |
credit = {m[1]: (m[2], m[3], m[4], re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", m[5]))
          for m in re.finditer(r"^\| `([^`]+)` \| \[(.+?)\]\((https://commons[^ ]+)\) \| (.+?) \| (.+?) \|", register, re.M)}
# The judgement table in lighting.md: | condition | photographs | what still differs |
lighting = Path("docs/hong-kong/lighting.md").read_text(encoding="utf-8")
part = lighting.split("## Beside photographs")[1].split("\n## ")[0]
judged = [[c.strip() for c in line.strip("|").split("|")] for line in part.splitlines() if line.startswith("| ") and "`" in line]

page = ['''<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hong Kong · schwe, local gallery</title>
<style>
body{margin:3vw;background:#171a1d;color:#e6e9ec;font:15px/1.5 system-ui}
h1,h2{font-weight:400;line-height:1.2;margin:1.6em 0 .5em}h1{font-size:2.4em;margin-top:0}
a{color:inherit;text-decoration-color:#7d8b96}nav a{margin-right:1em}
section{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:1.2vw}
figure{margin:0}img{width:100%;display:block;background:#101214}
figcaption{padding:.45em 0 1em;color:#b9c2c9}
@media(max-width:760px){section{grid-template-columns:1fr}}
</style><h1>Hong Kong</h1><p>Local only: it holds other people's photographs. Select a picture to see it at full size.</p><nav></nav>''']
links = []


def figure(path, label):
    return (f'<figure><a href="{path}"><img loading="lazy" alt="{text.escape(re.sub("<[^>]+>", "", label))}" src="{path}"></a>'
            f"<figcaption>{label}</figcaption></figure>")


def group(key, title, figures, columns=2):
    figures = [f for f in figures if f]
    if figures:
        links.append(f'<a href="#{key}">{title}</a>')
        page.append(f'<h2 id="{key}">{title}</h2><section style="--cols:{columns}">' + "".join(figures) + "</section>")


def shot(path, label=None):
    return figure(f"{path}.jpg", label or path.split("/")[-1]) if (root / f"{path}.jpg").exists() else ""


def photo(name):
    if name not in credit or not (root / "ref" / name).exists():
        return ""
    title, url, author, licence = credit[name]
    return figure(f"ref/{name}", f'<a href="{url}">{text.escape(title)}</a>, {text.escape(author)}, {text.escape(licence)}')


pairs = []
for condition, photographs, verdict in judged:
    key = re.search(r"`([a-z-]+)`", condition)[1]
    pairs += [shot(f"final/{key}", f"<b>{text.escape(condition.replace('`', ''))}.</b> {text.escape(verdict)}"),
              "".join(photo(n) for n in re.findall(r"`([^`]+\.jpg)`", photographs)) or "<figure><figcaption>No photograph found.</figcaption></figure>"]
group("beside", "Beside photographs", pairs)
names = lambda pattern: sorted(str(p.relative_to(root).with_suffix("")) for p in root.glob(pattern))
sizes = ("phone", "studio", "studio-phone", "ultrawide", "laptop", "tablet", "landscape")
group("all", "Every condition", [shot(n) for n in names("final/*.jpg") if not n.endswith(sizes)], 3)
group("phone", "Phone", [shot(n) for n in names("final/*-phone.jpg") if "studio" not in n], 6)
group("plaster", "Plaster", [shot(n) for n in names("final/*-studio*.jpg")], 3)
group("shapes", "Other windows", [shot(n) for n in names("final/*.jpg") if n.endswith(sizes[3:])], 3)
group("close", "Close views", [shot(n) for n in names("close/*.jpg")], 2)
group("studies", "Viewpoints, wide", [shot(n) for n in names("studies/*-wide.jpg")], 4)
group("studies-tall", "Viewpoints, tall", [shot(n) for n in names("studies/*-tall.jpg")], 8)
for city in ("new-york", "london", "paris", "tokyo", "sydney", "mecca"):
    group(city, city.replace("-", " ").title(), [shot(f"{v}/{city}/{s}", f"{s}, {v}") for s in ("noon", "night", "rain") for v in ("before", "after")])
bench = sorted((root / "bench").glob("*.json")) if (root / "bench").exists() else []
if bench:
    rows = "".join(f"<tr><td>{b.stem}<td>{m['medianMs']}<td>{m['p90Ms']}" for b in bench for m in [json.loads(b.read_text())])
    page.append(f"<h2>Frame time, ms</h2><table><tr><th>Shot<th>Median<th>90th percentile{rows}</table>")
group("photographs", "Every photograph", [photo(p.name) for p in sorted((root / "ref").glob("*.jpg"))], 4)
page[0] = page[0].replace("<nav></nav>", "<nav>" + "".join(links) + "</nav>")
(root / "index.html").write_text("\n".join(page) + "</html>\n", encoding="utf-8")
print(root / "index.html", len(credit), "photographs credited,", len(judged), "conditions judged")
