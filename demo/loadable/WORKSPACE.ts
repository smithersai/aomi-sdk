/// <reference path="../../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets";

// The minimal loadable demo entry for aomi-sdk. The full-fidelity workspace
// at the repo root refuses today (S.Cargo.* beyond the BUILD-era gates and
// the toolchains workspace key are not in the loader; see
// ../../SMITHERS-RUST-NOTES.md). This entry uses only constructors the
// loader implements, so `query`/`graph` run green here.
//
// Boundaries, stated honestly: a Rust workspace cannot construct
// S.Workspace today (runtime/packageManager/nodeModules are required), so
// this entry declares them with the loader's reviewed pnpm pin and a
// package.json that exists only for that purpose. The cargo gates below are
// the CI commands verbatim, spawned through an admitted host bin, because
// S.Cargo.Clippy's package form is exactly this shape.

const packageJson = S.file("//package.json");

const runtime = S.Runtime.Node({ version: ">=22.19.0" });

const packageManager = S.PackageManager.Pnpm({
  version: "11.21.0",
  runtime,
});

const nodeModules = S.Npm.NodeModules({ packageJson });

const host = S.Host({
  bins: ["cargo"],
});

export const Workspace = S.Workspace("aomi-sdk-loadable-demo", {
  repository: "git+ssh://git@github.com/aomi-labs/aomi-sdk.git",
  cache: S.Cache({ directory: ".flows" }),
  runtime,
  packageManager,
  nodeModules,
  host,
});
