"""Build per-browser extension zips without needing WSL/jq/zip binaries.

Mirrors publish.sh:
  - Chrome/Edge:   removes background.scripts (Chrome rejects it in MV3)
  - Firefox AMO:   keeps manifest as-is (needs both service_worker and scripts)

Ships _locales/, icons/ (minus icon.svg source), src/. Nothing else.
"""

import json
import os
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHIP_DIRS = ("_locales", "icons", "src")
EXCLUDE_FILES = {"icons/icon.svg"}


def build_zip(out_name, background_strip=False):
    with open(os.path.join(ROOT, "manifest.json"), encoding="utf-8") as f:
        manifest = json.load(f)
    if background_strip and "scripts" in manifest.get("background", {}):
        del manifest["background"]["scripts"]
    manifest_content = json.dumps(manifest, ensure_ascii=False, indent=2)

    out_path = os.path.join(ROOT, out_name)
    if os.path.exists(out_path):
        os.remove(out_path)

    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("manifest.json", manifest_content)
        for top in SHIP_DIRS:
            top_dir = os.path.join(ROOT, top)
            for dirpath, _dirnames, filenames in os.walk(top_dir):
                for fn in filenames:
                    abs_path = os.path.join(dirpath, fn)
                    rel = os.path.relpath(abs_path, ROOT).replace(os.sep, "/")
                    if rel in EXCLUDE_FILES:
                        continue
                    z.write(abs_path, rel)

    return out_path, os.path.getsize(out_path)


def main():
    for name, strip in [
        ("html-email-attachment-preview-chrome.zip", True),
        ("html-email-attachment-preview-firefox.zip", False),
    ]:
        path, size = build_zip(name, background_strip=strip)
        print(f"wrote {path}  ({size:,} bytes)")


if __name__ == "__main__":
    main()
