"""Build exact-print image mappings from the app's maintained Japanese index."""
from pathlib import Path
import json
from urllib.parse import urlparse

scanner = Path(__file__).resolve().parents[1]
source = (scanner.parent / 'mtg-jp-card-index.js').read_text(encoding='utf-8')
items = json.loads(source[source.index('['):source.rfind(']') + 1])
records = {}
for item in items:
    # noScryfallJapanese: a reviewed manual entry, some with a shop's picture (the MID showcase werewolves).
    if item.get('source') not in ['scryfall-ja', 'mtg-jp-card-gallery', 'mtg-jp-card-gallery-image'] and not item.get('noScryfallJapanese'):
        continue
    images = {kind: url for kind, url in item.get('images', {}).items()
              if isinstance(url, str) and urlparse(url).netloc in
              ['cards.scryfall.io', 'mtg-jp.com', 'media.wizards.com', 'gatherer-static.wizards.com', 'files.hareruyamtg.com']}
    if not images.get('normal') or not item.get('setCode') or not item.get('collectorNumber'):
        continue
    key = item['setCode'].lower() + ':' + str(item['collectorNumber'])
    if key not in records or item['source'] == 'scryfall-ja':
        records[key] = {'set': item['setCode'].lower(), 'number': str(item['collectorNumber']),
                        'oracleId': item.get('oracleId', ''), 'images': images, 'source': item['source']}
# Reviewed overrides have exact set/number/language/Oracle and source-page provenance.
overrides = json.loads((scanner / 'data/japanese-image-overrides.json').read_text(encoding='utf-8'))
for key, record in overrides.items():
    assert key == record['set'] + ':' + record['number'] and record['language'] == 'ja'
    assert record['oracleId'] and record['sourcePage'] and record['verifiedAt']
    records[key] = record
# Japanese printings that Scryfall lists in English only (Booster Fun, commander decks, special foils), found by set and
# number in Hareruya's Japanese products or the official Japanese gallery: [set, number, oracleId, name, picture, page].
# The page stays in that file, so the app downloads less.
# Also 119 printings (v463) whose Japanese Scryfall picture is another card's: FDN #355 showed the regular #258.
for set_code, number, oracle, name, url, page in json.loads((scanner / 'data/japanese-image-shop-prints.json').read_text(encoding='utf-8')):
    key = set_code + ':' + number
    assert oracle and page and urlparse(url).netloc in ['files.hareruyamtg.com', 'mtg-jp.com'], key
    if key not in records:
        records[key] = {'set': set_code, 'number': number, 'language': 'ja', 'oracleId': oracle,
                        **({'printedName': name} if name else {}), 'images': {'normal': url}, 'source': 'verified-print-image'}
(scanner / 'data/japanese-images.json').write_text(
    json.dumps(records, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(records), 'exact Japanese image mappings')
