/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as root } from "../PACKAGE.js"

const setup = S.Github.Setup({
  cacheUrl: S.Secret("SMITHERS_CACHE_URL"),
  cacheToken: S.Secret("SMITHERS_CACHE_TOKEN"),
})
const ci = S.Github.Workflow({
  name: "ci",
  on: {
    pullRequest: true,
    push: { branches: ["main", "publish"] },
    workflowDispatch: true,
  },
  setup,
  affected: true,
  run: [root.ci],
})
const releasePlugins = S.Github.Workflow({
  name: "release-plugins",
  on: { push: { branches: ["publish"] }, workflowDispatch: true },
  setup,
  run: [root.releasePlugins],
})
const github = S.Github.CiGen({
  workflows: [ci, releasePlugins],
  preserve: ["workflows/publish-sdk.yml", "workflows/smither.yaml"],
  changes: ["workflows/**", "actions/setup/**"],
})

export const Package = S.Package({
  targets: { ci, github, releasePlugins },
})
