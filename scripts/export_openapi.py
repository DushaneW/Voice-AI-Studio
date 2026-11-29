"""Write the runtime's OpenAPI schema to docs/api/openapi.json; CI uses --check.

The running runtime never serves its schema (docs and openapi URLs are off), so
the reference is generated offline from the same FastAPI app definition.
"""

import argparse
import json
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "docs" / "api" / "openapi.json"


def schema():
    sys.path.insert(0, str(ROOT / "runtime"))
    from nexus_runtime.api import create_app

    # The runtime opens a log file in the workspace; Windows cannot delete it
    # while the process lives, so cleanup errors are ignored.
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as directory:
        app = create_app(Path(directory) / "workspace", "x" * 43)
        document = app.openapi()
    document["info"]["description"] = (
        "Loopback API of the NEXUS runtime. Every request needs the per-launch "
        "bearer token; browser origins are rejected. The desktop app reaches a "
        "restricted subset of these routes through its Rust proxy."
    )
    document.setdefault("components", {})["securitySchemes"] = {
        "bearer": {"type": "http", "scheme": "bearer"}
    }
    document["security"] = [{"bearer": []}]
    return json.dumps(document, indent=2, sort_keys=True) + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    text = schema()
    if args.check:
        if not TARGET.exists() or TARGET.read_text(encoding="utf-8") != text:
            print("docs/api/openapi.json is stale; run scripts/export_openapi.py")
            return 1
        return 0
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(text, encoding="utf-8", newline="\n")
    print(f"wrote {TARGET.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
