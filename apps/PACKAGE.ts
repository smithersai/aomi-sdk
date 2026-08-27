/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as sdk } from "../sdk/PACKAGE.js"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})
const allApps = S.Cargo.AppSet({
  manifests: S.glob(["*/Cargo.toml"]),
})

const skippedApps = S.Cargo.AppSet({
  manifests: S.glob(["*/Cargo.toml"]),
  metadata: { aomi: { skip: true } },
})

const crates = S.Files.difference(allApps, skippedApps)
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
