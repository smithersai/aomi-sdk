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
export const Workspace = S.Workspace("aomi-sdk", {
  repository: "git+https://github.com/aomi-labs/aomi-sdk.git",
  cache: S.Cache({ directory: ".flows" }),
  toolchains: [rust],
  host,
  gitHooks: {
    prePush: root.prePush,
  },
})
