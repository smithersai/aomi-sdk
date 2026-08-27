#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
WIRE_TYPES = ROOT / "sdk" / "bin" / "build" / "deploy" / "types.rs"
STRUCT_RE = re.compile(r"^\s*(?:pub(?:\([^)]*\))?\s+)?struct\s+([A-Za-z][A-Za-z0-9_]*)\s*\{")
FIELD_RE = re.compile(r"^\s*pub(?:\([^)]*\))?\s+([a-z][a-z0-9_]*)\s*:")
ALIAS_RE = re.compile(r'\balias\s*=\s*"([^"]+)"')
RENAME_RE = re.compile(r'(?<!_)\brename\s*=\s*"([^"]+)"')
RENAME_ALL_RE = re.compile(r'\brename_all\s*=\s*"([^"]+)"')


@dataclass(frozen=True)
class Finding:
    file: str
    line: int
    message: str


@dataclass(frozen=True)
class RustStruct:
    name: str
    line: int
    attributes: str
    body_start: int
    body_end: int


def camel_case(name: str) -> str:
    head, *tail = name.split("_")
    return head + "".join(part[:1].upper() + part[1:] for part in tail)


def read_attribute(lines: list[str], start: int) -> tuple[str, int]:
    parts = [lines[start]]
    balance = lines[start].count("[") - lines[start].count("]")
    index = start + 1
    while balance > 0 and index < len(lines):
        parts.append(lines[index])
        balance += lines[index].count("[") - lines[index].count("]")
        index += 1
    return "".join(parts), index


def structs(lines: list[str]) -> list[RustStruct]:
    found: list[RustStruct] = []
    pending_attributes: list[str] = []
    index = 0
    while index < len(lines):
        stripped = lines[index].lstrip()
        if stripped.startswith("#["):
            attribute, index = read_attribute(lines, index)
            pending_attributes.append(attribute)
            continue

        match = STRUCT_RE.match(lines[index])
        if match is not None:
            balance = lines[index].count("{") - lines[index].count("}")
            end = index + 1
            while balance > 0 and end < len(lines):
                balance += lines[end].count("{") - lines[end].count("}")
                end += 1
            found.append(
                RustStruct(
                    name=match.group(1),
                    line=index + 1,
                    attributes="\n".join(pending_attributes),
                    body_start=index + 1,
                    body_end=max(index + 1, end - 1),
                )
            )
            pending_attributes.clear()
            index = end
            continue

        if stripped and not stripped.startswith(("///", "//!", "//")):
            pending_attributes.clear()
        index += 1
    return found


def primary_wire_name(field: str, field_attributes: str, struct_attributes: str) -> str:
    renamed = RENAME_RE.search(field_attributes)
    if renamed is not None:
        return renamed.group(1)
    rename_all = RENAME_ALL_RE.search(struct_attributes)
    if rename_all is not None and rename_all.group(1) == "camelCase":
        return camel_case(field)
    return field


def find_violations() -> list[Finding]:
    lines = WIRE_TYPES.read_text(encoding="utf-8").splitlines(keepends=True)
    findings: list[Finding] = []
    for item in structs(lines):
        if re.search(r"\bDeserialize\b", item.attributes) is None:
            continue

        field_attributes: list[str] = []
        index = item.body_start
        while index < item.body_end:
            stripped = lines[index].lstrip()
            if stripped.startswith("#["):
                attribute, index = read_attribute(lines, index)
                field_attributes.append(attribute)
                continue

            match = FIELD_RE.match(lines[index])
            if match is not None:
                field = match.group(1)
                attributes = "\n".join(field_attributes)
                field_attributes.clear()
                if "_" not in field:
                    index += 1
                    continue

                expected = {field, camel_case(field)}
                accepted = {primary_wire_name(field, attributes, item.attributes)}
                accepted.update(ALIAS_RE.findall(attributes))
                missing = sorted(expected - accepted)
                if missing:
                    findings.append(
                        Finding(
                            file=WIRE_TYPES.relative_to(ROOT).as_posix(),
                            line=index + 1,
                            message=(
                                f"{item.name}.{field} does not deserialize both snake_case "
                                f"and camelCase; missing {', '.join(missing)}"
                            ),
                        )
                    )
                index += 1
                continue

            if stripped and not stripped.startswith(("///", "//!", "//")):
                field_attributes.clear()
            index += 1
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Require deploy wire structs to accept snake_case and camelCase fields."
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
