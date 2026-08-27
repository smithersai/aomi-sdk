/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})
const fetch = S.Cargo.Fetch({
  workspace: S.file("//Cargo.toml"),
  outFiles: ["//Cargo.lock"],
  outDirs: ["//.cargo-home"],
  sandbox: { network: true },
})

const build = S.Cargo.Build({
  workspace: true,
  locked: true,
  offline: true,
  data: [srcs, fetch],
})
const buildCli = S.Cargo.Build({
  package: "aomi-sdk",
  features: ["cli"],
  bins: ["aomi-build"],
  locked: true,
  offline: true,
  data: [srcs, fetch],
  outDirs: ["//target"],
})
const buildDevRuntime = S.Cargo.Build({
  package: "aomi-sdk",
  features: ["dev-runtime"],
  bins: ["aomi-run"],
  locked: true,
  offline: true,
  data: [srcs, fetch],
  outDirs: ["//target"],
})

const clippy = S.Cargo.Clippy({
  workspace: true,
  lib: true,
  denyWarnings: true,
  locked: true,
  offline: true,
  data: [srcs, fetch],
})

const doc = S.Cargo.Doc({
  workspace: true,
  locked: true,
  offline: true,
  data: [srcs, fetch],
  outDirs: ["//target/doc"],
})
const format = S.Cargo.Fmt({
  workspace: true,
  data: [srcs],
  changes: ["**/*.rs"],
})
const test = S.Cargo.Test({
  package: "aomi-sdk",
  locked: true,
  offline: true,
  data: [srcs, fetch],
})

const testCli = S.Cargo.Test({
  package: "aomi-sdk",
  features: ["cli"],
  bins: ["aomi-build"],
  locked: true,
  offline: true,
  data: [srcs, fetch],
})

export const Package = S.Package({
  targets: {
    build,
    buildCli,
    buildDevRuntime,
    clippy,
    doc,
    fetch,
    format,
    srcs,
    test,
    testCli,
  },
})
