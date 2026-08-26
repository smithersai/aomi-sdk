/// <reference path="./smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as apps } from "./apps/PACKAGE.js"
import { Package as ext } from "./ext/PACKAGE.js"
import { Package as sdk } from "./sdk/PACKAGE.js"

const srcs = S.Filegroup({
  srcs: S.glob([
    "scripts/**",
    "prompts/**",
    "docs/**",
    "Cargo.toml",
    ".github/**",
    "AGENTS.md",
    "README.md",
  ]),
})

// ci.yml's changed-app detection disappears here: a cargo target is keyed
// on the sources cargo metadata reaches, so an unaffected app is a cache
// hit and costs nothing. The gate is the whole graph, not a path filter.
const ci = S.Suite({
  tests: [
    sdk.format,
    sdk.clippy,
    sdk.test,
    sdk.testCli,
    sdk.buildCli,
    sdk.buildDevRuntime,
    apps.format,
    apps.clippy,
    apps.test,
    apps.compile,
    ext.test,
  ],
})

const prePush = S.Suite({
  tests: [sdk.format, sdk.clippy, sdk.test],
})

// Gates the publish dry-run in CI when the SDK version moved; the script
// diffs sdk/Cargo.toml between base and head.
const sdkVersionBump = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_sdk_version_bump.py", "--base", "origin/main", "--head", "HEAD"],
  data: [S.file("//sdk/Cargo.toml"), S.file("//scripts/check_sdk_version_bump.py")],
})

// Fail stale plugin SDK releases: the plugins must be built against an SDK
// the host (origin/main) can load (release-plugins.yml's resolve job).
const releaseSdkGuard = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_release_sdk.py", "--release", "HEAD", "--host", "origin/main"],
  data: [S.file("//sdk/Cargo.toml"), S.file("//scripts/check_release_sdk.py")],
})

// release-plugins.yml's two-entry matrix as two keyed builds. The CLI
// drives per-app cargo build --lib into target/, copies the cdylibs into
// plugins/, and the release job writes plugins/manifest.json. The two
// triples are the release contract with product-mono (AOMI_PLUGINS_REPO).
const pluginsLinux = S.Shell.Build({
  bin: sdk.buildCli,
  args: ["compile", "--release", "--target", "x86_64-unknown-linux-gnu"],
  data: [apps.srcs, sdk.fetch],
  outDirs: ["plugins"],
})

const pluginsDarwin = S.Shell.Build({
  bin: sdk.buildCli,
  args: ["compile", "--release", "--target", "aarch64-apple-darwin"],
  data: [apps.srcs, sdk.fetch],
  outDirs: ["plugins"],
})

const releasePlugins = S.Suite({
  tests: [releaseSdkGuard, pluginsLinux, pluginsDarwin],
})

// cargo publish -p aomi-sdk, publish-sdk.yml's core. The version bump is
// proven, the full gates are green, and approval is the consent for the
// outward action.
const publishSdk = S.Shell.Run({
  command: "cargo publish -p aomi-sdk",
  gates: [sdkVersionBump, sdk.test, sdk.clippy, sdk.format],
  secrets: [S.Secret("CARGO_REGISTRY_TOKEN")],
  sandbox: { network: true },
  approval: "required",
})

// Agentic lane 1: clippy-fix-with-agent. The deterministic clippy verdict
// is the gate, the edit set is the crate sources, and maxRounds bounds the
// loop. A green settle means clippy and the tests both pass.
const clippyFix = S.Agent.Diff({
  agent: S.Agent.Codex("luna"),
  prompt: S.file("prompts/clippy-fix.md"),
  data: [srcs, sdk.srcs, ext.srcs],
  changes: ["**/*.rs"],
  gates: [sdk.clippy, sdk.test],
  maxRounds: 3,
})

// Agentic lane 2: dependency update/fix. The lockfile is a build output in
// this repo, so the write set is the manifests plus the fetch artifact;
// the gates prove the bumped tree builds, tests, and lints before the PR
// opens.
const dependencyUpdate = S.Agent.Pr({
  agent: S.Agent.Codex("luna"),
  prompt: S.file("prompts/dependency-update.md"),
  data: [srcs],
  changes: ["**/Cargo.toml", "Cargo.lock"],
  gates: [sdk.build, sdk.test, sdk.clippy],
  approval: "required",
  maxRounds: 3,
})

export const Package = S.Package({
  targets: {
    ci,
    clippyFix,
    dependencyUpdate,
    pluginsDarwin,
    pluginsLinux,
    prePush,
    publishSdk,
    releasePlugins,
    releaseSdkGuard,
    sdkVersionBump,
    srcs,
  },
})
