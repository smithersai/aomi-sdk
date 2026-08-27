/// <reference path="./smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as root } from "./PACKAGE.js"
const rust = S.Rust.Toolchain({
  workspace: S.file("//Cargo.toml"),
  channel: "1.91",
})
const host = S.Host({
  bins: ["cargo", "python3", "rustup"],
})

// Seats for the agentic lanes. luna writes the mechanical diffs (clippy fix,
// dependency bumps, capability narrowing); sol carries the SDK contract
// recipes that touch the wire type, FFI, and docs at once.
const agents = S.Agents({
  luna: S.Agent.Codex({ model: "luna" }),
  sol: S.Agent.Codex({ model: "sol" }),
})

export const Workspace = S.Workspace("aomi-sdk", {
  repository: "git+https://github.com/aomi-labs/aomi-sdk.git",
  cache: S.Cache({ directory: ".flows" }),
  toolchains: [rust],
  host,
  agents,
  gitHooks: {
    prePush: root.prePush,
  },
})
