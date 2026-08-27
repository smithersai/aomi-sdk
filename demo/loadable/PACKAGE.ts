/// <reference path="../../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets";
const srcs = S.Filegroup({
  srcs: S.glob(["**"]),
});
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
