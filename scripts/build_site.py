from pathlib import Path
import hashlib, re, shutil, subprocess
from urllib.parse import urlsplit, unquote

root = Path.cwd()
out = root / "_site"
out.mkdir(exist_ok=True)
tracked = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
for name in filter(None, tracked):
    p = Path(name)
    if p.parts[0].startswith(".") or p.parts[0] == "scripts" or p.name == "README.md":
        continue
    dest = out / p
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(root / p, dest)
versions = {p.relative_to(out).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()[:16]
            for p in out.rglob("*") if p.is_file() and p.suffix.lower() in (".css", ".js")}
pattern = re.compile(r'(?P<attr>\b(?:href|src)\s*=\s*)(?P<q>["\'])(?P<url>[^"\']+)(?P=q)', re.I)
count = 0
for page in out.rglob("*.html"):
    def replace(match):
        global count
        url = urlsplit(match["url"])
        if url.scheme or url.netloc or not url.path:
            return match[0]
        target = (out / unquote(url.path.lstrip("/"))) if url.path.startswith("/") else (page.parent / unquote(url.path))
        try:
            key = target.resolve().relative_to(out.resolve()).as_posix()
        except ValueError:
            return match[0]
        if key not in versions:
            return match[0]
        query = [q for q in url.query.split("&") if q and q.split("=", 1)[0] != "v"]
        query.append("v=" + versions[key])
        updated = url.path + "?" + "&".join(query) + ("#" + url.fragment if url.fragment else "")
        count += 1
        return match["attr"] + match["q"] + updated + match["q"]
    page.write_text(pattern.sub(replace, page.read_text(encoding="utf-8")), encoding="utf-8")
assert (out / "index.html").exists()
assert count > 0
print(f"Versioned {count} local CSS/JS references across {len(list(out.rglob('*.html')))} pages.")

# Regenerate legacy aggregate for older cached clients from the canonical project files.
import json
order = json.loads((out / "content/project-order.json").read_text(encoding="utf-8"))
projects = [json.loads((out / "content/projects" / (slug + ".json")).read_text(encoding="utf-8")) for slug in order]
assert [project["slug"] for project in projects] == order
(out / "content/projects.json").write_text(json.dumps(projects, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

# Preserve old public media URLs for bookmarks and cached pages, without cluttering CMS Media.
for move in json.loads((root / "scripts/media-migration-plan.json").read_text(encoding="utf-8"))["moves"]:
    old, new = out / move["old"], out / move["new"]
    if new.is_file() and not old.exists():
        old.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(new, old)
