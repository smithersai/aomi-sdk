#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import re
import tomllib
from dataclasses import asdict, dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
APPS_DIR = ROOT / "apps"
NAMESPACES_RE = re.compile(r"\bnamespaces\s*=\s*\[(?P<body>.*?)\]", re.DOTALL)
STRING_RE = re.compile(r'"([^"\\]*(?:\\.[^"\\]*)*)"')
EXECUTION_EVIDENCE_RE = re.compile(
    r"\b(?:stage_tx|commit_tx|commit_txs|commit_message|run_tx|"
    r"evm_commit_message|encode_and_call|svm_stage_[A-Za-z0-9_]*|"
    r"svm_commit_[A-Za-z0-9_]*)\b|"
    r"ToolReturn\s*::\s*with_routes|RouteStep\s*::|"
    r"(?:agent\s+)?host[^.\n]{0,120}(?:signs?|add\s+the\s+second\s+signature)"
    r"[^.\n]{0,120}submits?",
    re.IGNORECASE,
)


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


def write_namespaces(namespaces: list[str]) -> list[str]:
    return [
        namespace
        for namespace in namespaces
        if namespace == "evm-core"
        or (namespace.startswith("svm-") and namespace != "svm-reads")
    ]


def find_violations() -> list[Finding]:
    findings: list[Finding] = []
    for cargo_toml in app_manifests():
        app_dir = cargo_toml.parent
        lib_rs = app_dir / "src" / "lib.rs"
        if not lib_rs.is_file():
            continue

        manifest_source = lib_rs.read_text(encoding="utf-8")
        match = NAMESPACES_RE.search(manifest_source)
        if match is None:
            continue
        namespaces = STRING_RE.findall(match.group("body"))
        declared_write_namespaces = write_namespaces(namespaces)
        if not declared_write_namespaces:
            continue

        crate_source = "\n".join(
            path.read_text(encoding="utf-8")
            for path in sorted((app_dir / "src").rglob("*.rs"))
        )
        if EXECUTION_EVIDENCE_RE.search(crate_source):
            continue

        line = manifest_source.count("\n", 0, match.start()) + 1
        rendered = ", ".join(declared_write_namespaces)
        findings.append(
            Finding(
                file=relative(lib_rs),
                line=line,
                message=(
                    f"declares write namespace(s) {rendered} but its Rust sources "
                    "contain no execution verb or routed host step"
                ),
            )
        )
    return findings


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Find app crates that declare unused transaction namespaces."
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
