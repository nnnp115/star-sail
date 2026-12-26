"""Build the standalone HTML document. Requires only Python 3."""
from base64 import b64encode
from pathlib import Path
import json
import re

version = "0.6.2"
base = Path(__file__).resolve().parent
def read(name):
    return (base / name).read_text(encoding="utf-8")

def build():
    names = ['haven','north','amber','faces','rooms','sea','machine']
    assets = {k:b64encode((base / (k+".webp")).read_bytes()).decode("ascii") for k in names}
    bootstrap = """
    window.STAR_ASSETS = {};
    for(const [key,data] of Object.entries(%s)){
      const bytes = Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      window.STAR_ASSETS[key] = URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
    }
    """ % json.dumps(assets,separators=(',',':'))
    # Use the same versioned assets and script order as the web game.
    html = read("index.html")
    style = f'<link rel="stylesheet" href="style.css?v={version}">'
    scripts = re.findall(r'<script src="([\w-]+\.js)\?v='+re.escape(version)+r'"></script>',html)
    if style not in html or not scripts or len(scripts) != html.count('<script src='):
        raise ValueError("Use the current release version for every script and stylesheet in index.html")
    html = html.replace(style, '<style>'+read('style.css')+'</style>')
    for filename in scripts:
        js = read(filename)
        if filename=='art.js':
            js = bootstrap+js
        html = html.replace(f'<script src="{filename}?v={version}"></script>', '<script>'+js+'</script>')
    output = base / f'star-sail-v{version}.html'
    output.write_text(html,encoding='utf-8')
    print(output.name,output.stat().st_size)
if __name__=="__main__":
    build()
