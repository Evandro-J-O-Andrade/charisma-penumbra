from base64 import b64encode
from json import dumps
from pathlib import Path

root = Path(__file__).resolve().parent
art = {}
for path in sorted((root / 'assets').glob('*.webp')):
    key = 'stag' if path.stem == 'veado' else path.stem
    art[key] = 'data:image/webp;base64,' + b64encode(path.read_bytes()).decode()
scripts = ['game.js', 'festival.js', 'party.js', 'band-art.js', 'combat-audio.js',
           'scenery.js', 'wilds.js', 'world.js', 'shop.js', 'screen.js', 'survival.js', 'coop.js', 'origins.js', 'hunt.js']
source = '\n'.join((root / name).read_text() for name in scripts).replace('%%ART%%', dumps(art))
source += "\nstartJourneyMenu(); requestAnimationFrame(frame);"
html = (root / 'index.html').read_text().replace('%%CSS%%', '\n'.join((root / css).read_text() for css in ['game.css','mobile.css','survival.css','coop.css','origins.css'])).replace('%%JS%%', source)
(root.parent / 'Charisma-Penumbra.html').write_text(html)
