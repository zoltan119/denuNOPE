"""Packs denuNOPE for both kinds of browser. Run:  python build.py

denunope.xpi           Firefox and Zen: extension/ as it is
denunope-chromium.zip  Chromium: the same files with the manifest and icons from chromium/
"""
import json
import zipfile
from pathlib import Path

here = Path(__file__).parent
shared = {file.name: file for file in (here / "extension").iterdir()}
chromium = {name: file for name, file in shared.items() if not name.endswith(".svg")}
chromium |= {file.name: file for file in (here / "chromium").iterdir()}

versions = {json.loads(files["manifest.json"].read_text("utf-8"))["version"] for files in (shared, chromium)}
if len(versions) > 1:
    raise SystemExit(f"The two manifests have different versions: {', '.join(sorted(versions))}")

for name, files in {"denunope.xpi": shared, "denunope-chromium.zip": chromium}.items():
    with zipfile.ZipFile(here / name, "w", zipfile.ZIP_DEFLATED) as package:
        for file in sorted(files):
            package.write(files[file], file)
    print(name, *versions, (here / name).stat().st_size, "bytes")
