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
const sdkVersionBump = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_sdk_version_bump.py", "--base", "origin/main", "--head", "HEAD"],
  data: [S.file("//sdk/Cargo.toml"), S.file("//scripts/check_sdk_version_bump.py")],
})
const releaseSdkGuard = S.Shell.Test({
  bin: S.Host.bin("python3"),
  args: ["scripts/check_release_sdk.py", "--release", "HEAD", "--host", "origin/main"],
  data: [S.file("//sdk/Cargo.toml"), S.file("//scripts/check_release_sdk.py")],
})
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
const publishSdk = S.Shell.Run({
  command: "cargo publish -p aomi-sdk",
  gates: [sdkVersionBump, sdk.test, sdk.clippy, sdk.format],
  secrets: [S.Secret("CARGO_REGISTRY_TOKEN")],
  sandbox: { network: true },
  approval: "required",
})
const clippyFix = S.Agent.Diff({
  agent: S.Agent.Codex("luna"),
  prompt: S.file("prompts/clippy-fix.md"),
  data: [srcs, sdk.srcs, ext.srcs],
  changes: ["**/*.rs"],
  gates: [sdk.clippy, sdk.test],
  maxRounds: 3,
})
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
