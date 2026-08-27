#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
import tomllib
from collections import defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
APPS_DIR = ROOT / "apps"
CREDENTIAL_RE = re.compile(r"(?:KEY|SECRET|TOKEN|PASS(?:PHRASE)?|PRIVATE)")
CONST_STRING_RE = re.compile(
    r"\b(?:const|static)\s+([A-Z][A-Z0-9_]*)\s*(?::[^=;]+)?=\s*\"([^\"]+)\"\s*;"
)
ENV_VAR_RE = re.compile(
    r"\b(?:std\s*::\s*)?env\s*::\s*var\s*\(\s*"
    r'(?:"(?P<literal>[^\"]+)"|(?P<identifier>[A-Z][A-Z0-9_]*))\s*\)'
)
SECRET_SLOT_RE = re.compile(r'\bSecret\s*::\s*new\s*\(\s*"([^\"]+)"')
SCREAMING_NAME_RE = re.compile(r"\b[A-Z][A-Z0-9_]{2,}\b")
EXEMPT_SUFFIXES = ("_API_URL", "_API_ENDPOINT")


@dataclass(frozen=True)
class Finding:
    file: str
    line: int
    message: str


def relative(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def app_manifests() -> list[Path]:
    manifests: list[Path] = []
    for path in sorted(APPS_DIR.glob("*/Cargo.toml")):
        manifest = tomllib.loads(path.read_text(encoding="utf-8"))
        package = manifest.get("package", {})
        if not package.get("name"):
            continue
        metadata = package.get("metadata", {}).get("aomi", {})
        if metadata.get("skip") is True:
            continue
        manifests.append(path)
    return manifests


def credential_name(name: str) -> bool:
    return CREDENTIAL_RE.search(name) is not None and not name.endswith(EXEMPT_SUFFIXES)


def app_constants(sources: dict[Path, str]) -> dict[str, str]:
    values: defaultdict[str, set[str]] = defaultdict(set)
    for source in sources.values():
        for name, value in CONST_STRING_RE.findall(source):
            values[name].add(value)
    return {name: next(iter(found)) for name, found in values.items() if len(found) == 1}


def resolve_identifier(
    identifier: str,
    local_constants: dict[str, str],
    constants: dict[str, str],
    mentioned_names: set[str],
) -> str | None:
    resolved = local_constants.get(identifier, constants.get(identifier))
    if resolved is not None:
        return resolved

    suffix = identifier.removesuffix("_VAR")
    candidates = {
        name
        for name in mentioned_names
        if name != identifier and name.endswith(suffix) and credential_name(name)
    }
    preferred = {name for name in candidates if "_TEST_" not in name}
    if len(preferred) == 1:
        return next(iter(preferred))
    if len(candidates) == 1:
        return next(iter(candidates))
    return None


def declared_slots(lib_rs: Path) -> set[str]:
    if not lib_rs.is_file():
        return set()
    return set(SECRET_SLOT_RE.findall(lib_rs.read_text(encoding="utf-8")))


def find_violations() -> list[Finding]:
    findings: list[Finding] = []
    for cargo_toml in app_manifests():
        app_dir = cargo_toml.parent
        source_paths = sorted((app_dir / "src").rglob("*.rs"))
        sources = {
            path: path.read_text(encoding="utf-8")
            for path in source_paths
        }
        constants = app_constants(sources)
        mentioned_names = {
            name
            for source in sources.values()
            for name in SCREAMING_NAME_RE.findall(source)
        }
        slots = declared_slots(app_dir / "src" / "lib.rs")

        for path, source in sources.items():
            local_constants = dict(CONST_STRING_RE.findall(source))
            for match in ENV_VAR_RE.finditer(source):
                name = match.group("literal")
                identifier = match.group("identifier")
                if name is None and identifier is not None:
                    name = resolve_identifier(
                        identifier, local_constants, constants, mentioned_names
                    )
                if name is None or not credential_name(name) or name in slots:
                    continue
                line = source.count("\n", 0, match.start()) + 1
                findings.append(
                    Finding(
                        file=relative(path),
                        line=line,
                        message=(
                            f"reads credential {name} via env::var but "
                            "src/lib.rs declares no matching Secret::new slot"
                        ),
                    )
                )
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Find app credential reads missing from DynManifest secret slots."
    )
    parser.add_argument("--json", action="store_true", help="emit machine-readable output")
    args = parser.parse_args()

    findings = find_violations()
    if args.json:
        print(json.dumps({"findings": [asdict(finding) for finding in findings]}))
    else:
        for finding in findings:
            print(f"{finding.file}:{finding.line}: {finding.message}")
    return 1 if findings else 0


if __name__ == "__main__":
    raise SystemExit(main())
