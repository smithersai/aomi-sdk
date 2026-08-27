/// <reference path="../../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets";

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
