"""Retrieve one hash-pinned official supplemental source, never execute archive metadata."""
from pathlib import Path
import hashlib,io,json,urllib.request,zipfile
R=Path(__file__).resolve().parents[1]
recipe=json.loads((R/'INPUT_RECIPE.json').read_text())
blob=urllib.request.urlopen(recipe['source_url'],timeout=60).read()
with zipfile.ZipFile(io.BytesIO(blob)) as archive:
 body=archive.read('opera_supp/'+recipe['source_path'])
assert hashlib.sha256(body).hexdigest()==recipe['source_sha256']
p=R/'sources/supplement'/recipe['source_path'];p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(body)
print('Acquired hash-matched official aggregation source')
