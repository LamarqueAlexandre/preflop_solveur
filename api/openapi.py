"""Write the OpenAPI schema of the API: ``uv run python -m api.openapi [PATH]``.

The front generates its TypeScript types from this file (``npm run gen:api``).
No server is started: the schema comes from the routes alone.
"""

import argparse
import json
import tempfile
from pathlib import Path
from typing import Any

from api.app import create_app
from engine.library import FileSolutionStore

DEFAULT_OUTPUT = Path(__file__).resolve().parents[1] / "web" / "openapi.json"


def openapi_schema() -> dict[str, Any]:
    """Schema of the full API (every router is mounted whatever the stores)."""
    with tempfile.TemporaryDirectory() as root:
        schema: dict[str, Any] = create_app(FileSolutionStore(Path(root))).openapi()
    return schema


def render(schema: dict[str, Any]) -> str:
    """Stable text: sorted keys, two-space indent, final newline."""
    return json.dumps(schema, indent=2, ensure_ascii=False, sort_keys=True) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m api.openapi", description=__doc__)
    parser.add_argument("output", nargs="?", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    args.output.write_text(render(openapi_schema()), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
