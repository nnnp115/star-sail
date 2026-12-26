"""Build the standalone HTML document. Requires only Python 3."""
from base64 import b64encode
from pathlib import Path
import json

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
    html = read("index.html").replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
    for filename in ['art.js','arcade.js','ports.js','atlas.js','navigation.js','chart.js','voyage.js','encounters.js','helm.js','naval-art.js','patrol.js','table-art.js','table.js','game.js']:
        js = read(filename)
        if filename=='art.js':
            js = bootstrap+js
        html = html.replace('<script src="'+filename+'"></script>', '<script>'+js+'</script>')
    output = base / 'star-sail-v0.6.1.html'
    output.write_text(html,encoding='utf-8')
    print(output.name,output.stat().st_size)
if __name__=="__main__":
    build()
