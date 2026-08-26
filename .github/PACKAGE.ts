/// <reference path="../smithers.d.ts" />
import { Smithers as S } from "@smthrs/targets"
import { Package as root } from "../PACKAGE.js"

const setup = S.Github.Setup({
  cacheUrl: S.Secret("SMITHERS_CACHE_URL"),
  cacheToken: S.Secret("SMITHERS_CACHE_TOKEN"),
})

// ci.yml as an affected pipeline: the workspace gate, the CLI builds, and
// the plugin compile. The changed-app detection job is subsumed by
// per-crate keying.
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

// release-plugins.yml: the host-compat guard, then both release triples.
const releasePlugins = S.Github.Workflow({
  name: "release-plugins",
  on: { push: { branches: ["publish"] }, workflowDispatch: true },
  setup,
  run: [root.releasePlugins],
})

// publish-sdk.yml stays hand-written (manual dispatch with force_publish
// and the prod environment). smither.yaml stays hand-written: it already
// runs the current smithers-orchestrator (aomi-scrum's coordinate
// workflow), the legacy Smithers integration this repo predates.
const github = S.Github.CiGen({
  workflows: [ci, releasePlugins],
  preserve: ["workflows/publish-sdk.yml", "workflows/smither.yaml"],
  changes: ["workflows/**", "actions/setup/**"],
})

export const Package = S.Package({
  targets: { ci, github, releasePlugins },
})
