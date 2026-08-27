/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as sdk } from "../sdk/PACKAGE.js"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})
const syncClients = S.Generate({
  bin: sdk.buildCli,
  args: ["gen-client", "--all", "--force"],
  data: [S.glob(["specs/**"])],
  changes: ["Cargo.toml", "specs/*.preprocessed.yaml", "src/**"],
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
