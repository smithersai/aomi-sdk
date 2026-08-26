/// <reference path="../../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets";

// ci.yml's gates, verbatim. cargo walks up from this directory to the repo
// root Cargo.toml, so the commands are identical to CI's. Networked
// variants carry the registry fetch the full-fidelity design assigns to
// //:cargoFetch; once S.Cargo.Fetch lands these become --offline with the
// fetch resource as a data edge.
const fmt = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["fmt", "--all", "--", "--check"],
  data: [],
});

const clippy = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["clippy", "--workspace", "--lib", "--", "-Dwarnings"],
  data: [],
  sandbox: { network: true },
});

const test = S.Shell.Test({
  bin: S.Host.bin("cargo"),
  args: ["test", "-p", "aomi-sdk"],
  data: [],
  sandbox: { network: true },
});

const prePush = S.Suite({
  tests: [fmt, clippy, test],
});

export const Package = S.Package({
  targets: { clippy, fmt, prePush, test },
});
