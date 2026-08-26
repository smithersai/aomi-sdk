/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"

const srcs = S.Filegroup({
  srcs: S.glob(["**", "!target/**"]),
})

// The one network step, modeled as a dynamic resource: a workflow whose
// static deliverables (Cargo.lock and the vendored registry under
// .cargo-home) every other cargo target consumes offline. This is the
// node_modules rule from the factory model: dynamic install and static
// dependents, applied to a repo that gitignores its lockfile. The verdict
// plus the declared deliverables are the whole cache contract; the unit
// graph inside the registry is deliberately opaque.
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

// cargo build -p aomi-sdk --features cli --bin aomi-build: the codegen and
// compile driver every app target and the plugin releases run through.
const buildCli = S.Cargo.Build({
  package: "aomi-sdk",
  features: ["cli"],
  bins: ["aomi-build"],
  locked: true,
  offline: true,
  data: [srcs, fetch],
  outDirs: ["//target"],
})

// cargo build -p aomi-sdk --features dev-runtime --bin aomi-run: the local
// REPL runtime the smoke stage loads plugins with.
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

// rustfmt check; --write formats. CI pins the same stable 1.91 for both
// build and fmt, so no nightly split like optimism's.
const format = S.Cargo.Fmt({
  workspace: true,
  data: [srcs],
  changes: ["**/*.rs"],
})

// cargo test -p aomi-sdk (the lib plus the integration suites in
// sdk/tests/) and cargo test -p aomi-sdk --features cli --bin aomi-build,
// mirroring ci.yml.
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
