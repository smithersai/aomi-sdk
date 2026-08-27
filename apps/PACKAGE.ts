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

// A namespace is authority granted by the host. Read-only app crates must not
// inherit EVM or SVM write lanes merely because the scaffold defaulted to one.
const leastPrivilegeNamespaces = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_namespaces.py"],
  data: [srcs, S.file("//scripts/check_namespaces.py")],
})

// Every credential read must be visible in DynManifest so the host's required
// secret gate can enforce it before a tool runs (#47, #87).
const undeclaredSecretSlot = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_secret_slots.py"],
  data: [
    srcs,
    S.file("//scripts/check_secret_slots.py"),
    S.file("//sdk/src/secrets.rs"),
  ],
})

const narrowNamespaces = S.Agent.Diff({
  agent: S.Agents.luna,
  prompt: S.file("//prompts/narrow-namespaces.md"),
  payload: {
    app: S.Input.String("app crate name under apps/"),
  },
  data: [srcs],
  changes: ["*/src/lib.rs"],
  gates: [compile],
  maxRounds: 2,
})

const declareSecretSlots = S.Agent.Diff({
  agent: S.Agents.luna,
  prompt: S.file("//prompts/declare-secret-slots.md"),
  payload: {
    app: S.Input.String("app crate name under apps/"),
  },
  data: [srcs, S.file("//sdk/src/secrets.rs")],
  changes: ["*/src/**"],
  gates: [compile, clippy],
  maxRounds: 2,
})

// One approval-gated PR batches the deterministic findings after every app
// compiles and both capability lints are clean.
const capabilitySweep = S.Agent.Pr({
  agent: S.Agents.luna,
  prompt: S.file("//prompts/capability-sweep.md"),
  data: [srcs, S.file("//sdk/src/secrets.rs")],
  changes: ["*/src/**"],
  gates: [compile, clippy, leastPrivilegeNamespaces, undeclaredSecretSlot],
  approval: "required",
})

export const Package = S.Package({
  targets: {
    capabilitySweep,
    clippy,
    compile,
    declareSecretSlots,
    format,
    leastPrivilegeNamespaces,
    narrowNamespaces,
    srcs,
    test,
    undeclaredSecretSlot,
  },
})
