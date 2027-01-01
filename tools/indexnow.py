import json
import os
import subprocess
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

DOMAIN = "diogoarantes.com.br"
BASE = f"https://{DOMAIN}"
KEY = Path("page/indexnow.txt").read_text().strip()

before = os.getenv("INDEXNOW_BEFORE", "")
after = os.getenv("GITHUB_SHA", "HEAD")

if not before or before == "0" * 40:
    print("IndexNow: sem commit anterior; envio ignorado.")
    raise SystemExit(0)

changed = subprocess.check_output(
    ["git", "diff", "--name-only", "--diff-filter=ACMRT",
     before, after, "--", "page/"],
    text=True
).splitlines()

root = ET.parse("page/sitemap.xml").getroot()
ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
canonical = {
    x.text for x in root.findall(".//s:loc", ns)
    if x.text
}

urls = set()

for filename in changed:
    if not filename.endswith(".html"):
        continue

    relative = Path(filename).relative_to("page")

    if relative.name == "index.html":
        suffix = "" if relative.parent == Path(".") else relative.parent.as_posix() + "/"
    else:
        suffix = relative.as_posix()

    url = BASE + "/" + suffix
    if url in canonical:
        urls.add(url)

# Primeira ativacao: testar com a pagina inicial.
if "page/indexnow.txt" in changed:
    urls.add(BASE + "/")

if not urls:
    print("IndexNow: nenhuma pagina indexavel alterada.")
    raise SystemExit(0)

key_url = BASE + "/indexnow.txt"

for attempt in range(6):
    try:
        with urllib.request.urlopen(key_url, timeout=15) as response:
            if response.read().decode().strip() == KEY:
                break
    except Exception:
        pass
    time.sleep(5)
else:
    raise RuntimeError("Arquivo IndexNow ainda indisponivel no dominio")

payload = {
    "host": DOMAIN,
    "key": KEY,
    "keyLocation": key_url,
    "urlList": sorted(urls),
}

request = urllib.request.Request(
    "https://api.indexnow.org/indexnow",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json; charset=utf-8"},
    method="POST",
)

with urllib.request.urlopen(request, timeout=30) as response:
    print(f"IndexNow: HTTP {response.status}, {len(urls)} URLs enviadas")
