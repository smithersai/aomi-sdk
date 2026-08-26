/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as sdk } from "../sdk/PACKAGE.js"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})

// Crate-set algebra. Every apps/<name>/Cargo.toml is its own excluded
// workspace (the root manifest excludes all 35 of them); S.Cargo.AppSet is
// the crate-set surface and settles to the same set type as S.Go.Packages
// and S.ImportClosure, so S.Files.difference composes the way it does in
// optimism. The skip set reads [package.metadata.aomi] skip = true, the
// compile driver's own opt-out: sdk/bin/build/compile/mod.rs parses that
// key off every apps/*/Cargo.toml and skips the crate when it is true. No
// app crate sets it today, so skippedApps is empty and the difference is
// exercised as the operator under review; see SMITHERS-RUST-NOTES.md.
const allApps = S.Cargo.AppSet({
  manifests: S.glob(["*/Cargo.toml"]),
})

const skippedApps = S.Cargo.AppSet({
  manifests: S.glob(["*/Cargo.toml"]),
  metadata: { aomi: { skip: true } },
})

const crates = S.Files.difference(allApps, skippedApps)

// The per-app validation trio from AGENTS.md, keyed per crate on the
// manifest and the sources cargo metadata reaches from it. Each app is its
// own lockfile domain, so each consumes the fetch output offline.
const format = S.Cargo.Fmt({
  crates,
  data: [srcs],
  changes: ["**/*.rs"],
})

const clippy = S.Cargo.Clippy({
  crates,
  lib: true,
  denyWarnings: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
})

const test = S.Cargo.Test({
  crates,
  noRun: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
})

// aomi-build compile per crate: cargo build --lib --manifest-path with
// CARGO_HOME pinned to the repo's .cargo-home, then the cdylib copy into
// plugins/. Five crates (jupiter, marinade, molinar, polymarket,
// svm-transfer) also emit an rlib so their unit tests link.
const compile = S.Cargo.Build({
  crates,
  lib: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
  outDirs: ["//target", "//plugins"],
})

export const Package = S.Package({
  targets: { clippy, compile, format, srcs, test },
})
