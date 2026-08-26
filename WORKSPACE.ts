/// <reference path="./smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as root } from "./PACKAGE.js"

// No mise.toml, no rust-toolchain.toml, and no committed Cargo.lock: CI
// pins the toolchain to 1.91 (dtolnay/rust-toolchain in
// .github/workflows/ci.yml) and the lockfile is gitignored — this is a
// library/plugin repo, so a lockfile is a build output, not API. The
// toolchain layer takes the channel as declared text; the fetch workflow
// (//sdk:fetch) produces the lockfile the static targets consume.
const rust = S.Rust.Toolchain({
  workspace: S.file("//Cargo.toml"),
  channel: "1.91",
})

// cargo and rustup drive every target below; python3 backs the two release
// guard scripts (scripts/check_sdk_version_bump.py,
// scripts/check_release_sdk.py).
const host = S.Host({
  bins: ["cargo", "python3", "rustup"],
})

// A Cargo workspace has no Node runtime or package manager, so a
// `toolchains` layer list replaces force's runtime/packageManager pair,
// exactly as in optimism's WORKSPACE.ts. Targets reach the layer through
// S.Cargo.*.
export const Workspace = S.Workspace("aomi-sdk", {
  repository: "git+https://github.com/aomi-labs/aomi-sdk.git",
  cache: S.Cache({ directory: ".flows" }),
  toolchains: [rust],
  host,
  gitHooks: {
    prePush: root.prePush,
  },
})
