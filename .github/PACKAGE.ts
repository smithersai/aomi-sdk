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
const publishSdk = S.Github.Workflow({
  name: "publish-sdk",
  on: {
    push: { branches: ["main"] },
    workflowDispatch: {
      inputs: {
        force_publish: {
          description: "Publish the current SDK version even if it was already present on main",
          required: true,
          default: false,
          type: "boolean",
        },
      },
    },
  },
  env: { CARGO_TERM_COLOR: "always" },
  environment: "prod",
  jobName: "Publish aomi-sdk",
  runsOn: "blacksmith-4vcpu-ubuntu-2404",
  steps: [
    { uses: "actions/checkout@v4", with: { "fetch-depth": "0" } },
    {
      name: "Check SDK version bump",
      id: "sdk-version",
      env: {
        SDK_BASE_SHA: "${{ github.event_name == 'push' && github.event.before || github.sha }}",
        FORCE_PUBLISH: "${{ inputs.force_publish || false }}",
      },
      run: [
        "args=(",
        "  --base \"$SDK_BASE_SHA\"",
        "  --head \"${{ github.sha }}\"",
        "  --github-output \"$GITHUB_OUTPUT\"",
        ")",
        "if [ \"$FORCE_PUBLISH\" = \"true\" ]; then",
        "  args+=(--force-publish)",
        "fi",
        "python3 scripts/check_sdk_version_bump.py \"${args[@]}\"",
      ].join("\n"),
    },
    {
      name: "Install Rust",
      if: "steps.sdk-version.outputs.publish_sdk == 'true'",
      uses: "dtolnay/rust-toolchain@stable",
      with: { toolchain: "1.91" },
    },
    {
      name: "Restore cargo cache",
      if: "steps.sdk-version.outputs.publish_sdk == 'true'",
      uses: "Swatinem/rust-cache@v2",
    },
    {
      name: "Publish summary",
      if: "steps.sdk-version.outputs.publish_sdk == 'true'",
      run: "echo \"Publishing aomi-sdk v${{ steps.sdk-version.outputs.sdk_version }}\"",
    },
    {
      name: "Publish aomi-sdk",
      if: "steps.sdk-version.outputs.publish_sdk == 'true'",
      run: "cargo publish -p aomi-sdk",
      env: { CARGO_REGISTRY_TOKEN: "${{ secrets.CARGO_REGISTRY_TOKEN }}" },
    },
    {
      name: "Skip publish when SDK is unchanged",
      if: "steps.sdk-version.outputs.publish_sdk != 'true'",
      run: "echo \"SDK unchanged on this main push; skipping publish.\"",
    },
  ],
  run: [],
})
const coordinate = S.Github.Workflow({
  name: "coordinate",
  on: {
    pullRequest: { types: ["opened", "reopened", "ready_for_review", "labeled"] },
    issues: { types: ["opened", "labeled"] },
  },
  permissions: { contents: "read", "pull-requests": "write", issues: "read" },
  concurrency: { group: "coordinate-${{ github.repository }}", cancelInProgress: false },
  condition: "github.event_name != 'pull_request' || github.event.pull_request.state == 'open'",
  steps: [
    {
      name: "Checkout coordinator",
      uses: "actions/checkout@v4",
      with: {
        repository: "aomi-labs/aomi-scrum",
        token: "${{ secrets.SMITHER_COORDINATOR_TOKEN }}",
      },
    },
    { uses: "oven-sh/setup-bun@v2", with: { "bun-version": "1.3" } },
    {
      uses: "actions/cache@v4",
      with: {
        path: ".smithers/state",
        key: "coordinate-state-${{ github.repository }}-${{ github.run_id }}",
        "restore-keys": "coordinate-state-${{ github.repository }}-",
      },
    },
    { name: "Install workflow deps", workingDirectory: ".smithers", run: "bun install" },
    {
      name: "Run coordinate (this repo only)",
      env: {
        SMITHER_OPENAI_API_KEY: "${{ secrets.SMITHER_OPENAI_API_KEY }}",
        ANTHROPIC_API_KEY: "${{ secrets.SMITHER_ANTHROPIC_API_KEY }}",
        SMITHER_DISCORD_WEBHOOK_URL: "${{ secrets.SMITHER_DISCORD_WEBHOOK_URL }}",
        GH_TOKEN: "${{ github.token }}",
        PR_NUMBER: "${{ github.event.pull_request.number }}",
      },
      run: [
        "INPUT='{\"dryRun\":false,\"minSeverity\":\"high\",\"repos\":[\"${{ github.repository }}\"]'",
        "[ -n \"$PR_NUMBER\" ] && INPUT=\"$INPUT,\\\"prNumber\\\":$PR_NUMBER\"",
        "INPUT=\"$INPUT}\"",
        "echo \"input: $INPUT\"",
        "bunx smithers-orchestrator up .smithers/workflows/coordinate.tsx --input \"$INPUT\"",
      ].join("\n"),
    },
  ],
  run: [],
})
const github = S.Github.CiGen({
  workflows: [ci, coordinate, publishSdk, releasePlugins],
  changes: ["workflows/**", "actions/setup/**"],
})

export const Package = S.Package({
  targets: { ci, coordinate, github, publishSdk, releasePlugins },
})
