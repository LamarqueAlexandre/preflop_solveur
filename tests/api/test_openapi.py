"""The OpenAPI schema committed for the front is up to date (issue #35)."""

from api.openapi import DEFAULT_OUTPUT, openapi_schema, render


def test_committed_schema_is_up_to_date() -> None:
    committed = DEFAULT_OUTPUT.read_text(encoding="utf-8")
    assert committed == render(openapi_schema()), (
        "web/openapi.json is stale: run `uv run python -m api.openapi`, "
        "then `npm run gen:api` in web/"
    )


def test_schema_covers_every_route_group() -> None:
    paths = openapi_schema()["paths"]
    for prefix in ("/solutions", "/jobs", "/villain-strategies", "/training/sessions"):
        assert any(path.startswith(prefix) for path in paths), prefix
