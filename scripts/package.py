"""Build the installable archive from an explicit allowlist of runtime files."""
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
version = json.loads((root / "manifest.json").read_text())["version"]
output = root / "dist" / f"echo-{version}.zip"
output.parent.mkdir(exist_ok=True)
paths = ["manifest.json", "index.html", "popup.html", "style.css", "LICENSE"]
paths += [p.relative_to(root).as_posix() for pattern in ["src/*.mjs", "assets/*.png", "assets/mark.svg"]
          for p in root.glob(pattern)]
with ZipFile(output, "w") as archive:
    for name in sorted(paths):
        info = ZipInfo(name)
        info.external_attr = 0o100644 << 16
        archive.writestr(info, (root / name).read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(output) as archive:
    assert archive.testzip() is None
    assert "manifest.json" in archive.namelist()
print(output)
