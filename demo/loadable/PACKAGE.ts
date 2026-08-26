/// <reference path="../../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets";

// Keys only this entry's own declarations: the crate tree sits above this
// workspace root, which is exactly the boundary the full-fidelity files
// model with S.Cargo.AppSet once the loader admits it.
const srcs = S.Filegroup({
  srcs: S.glob(["**"]),
});

// ci.yml's gates, verbatim. cargo walks up from this directory to the repo
// root Cargo.toml, so the commands are identical to CI's. Networked
// variants carry the registry fetch the full-fidelity design assigns to
// //:fetch; once S.Cargo.Fetch lands these become --offline with the fetch
// resource as a data edge.
const fmt = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["fmt", "--all", "--", "--check"],
  data: [srcs],
});

const clippy = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["clippy", "--workspace", "--lib", "--", "-Dwarnings"],
  data: [srcs],
  sandbox: { network: true },
});

const test = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["test", "-p", "aomi-sdk"],
  data: [srcs],
  gates: [fmt, clippy],
  sandbox: { network: true },
});

// cargo build -p aomi-sdk --features cli --bin aomi-build. target/ is
// cargo's own store; it sits above this root by the same boundary.
const buildCli = S.Shell.Build({
  bin: S.Host.bin("cargo"),
  args: ["build", "-p", "aomi-sdk", "--features", "cli", "--bin", "aomi-build"],
  data: [srcs],
  outDirs: ["../../target/debug"],
  sandbox: { network: true },
});

const prePush = S.Suite({
  tests: [fmt, clippy, test],
});

export const Package = S.Package({
  targets: { buildCli, clippy, fmt, prePush, srcs, test },
});
