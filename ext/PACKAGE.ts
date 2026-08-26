/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as sdk } from "../sdk/PACKAGE.js"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})

// 21 provider features over progenitor-generated OpenAPI clients; apps
// compile only the features they name. The generated modules are committed
// codegen: check mode fails on drift, --write regenerates from
// specs/<provider>.yaml. The generator is the SDK's own CLI, so the tool
// edge is the build target — the same pattern as optimism's linter binary.
const syncClients = S.Generate({
  bin: sdk.buildCli,
  args: ["gen-client", "--all"],
  data: [S.glob(["specs/**"])],
  changes: ["src/**"],
})

const build = S.Cargo.Build({
  package: "aomi-ext",
  allFeatures: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
})

const clippy = S.Cargo.Clippy({
  package: "aomi-ext",
  allFeatures: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
})

const test = S.Cargo.Test({
  package: "aomi-ext",
  allFeatures: true,
  locked: true,
  offline: true,
  data: [srcs, sdk.fetch],
})

export const Package = S.Package({
  targets: { build, clippy, srcs, syncClients, test },
})
