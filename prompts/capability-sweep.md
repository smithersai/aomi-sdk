# Workflow: open the app capability-audit sweep PR

Prepare one reviewable PR that batches already-proven namespace and secret-slot
fixes across app crates. The rule is the least-privilege manifest contract from
AGENTS.md's runtime rules, backed by the manual secret rollout in aomi-sdk PR
#47 and the namespace work in PRs #12-#14.

Work in this order:

1. Run both deterministic audits and group findings by app.
2. Apply namespace reductions and secret declarations one app at a time,
   preserving every `ToolReturn::with_routes` plan and callback artifact.
3. Compile each touched app before proceeding. For apps that stage or sign,
   mention whether a world-markets-style guard table is appropriate; do not add
   one without evidence.
4. In the PR body, include each app's rendered permissions block from
   `aomi-build compile --app <app>` and the aggregate count of apps that held
   unused EVM signing authority.

Do not mix dependency updates, generated-client changes, API migrations, or SDK
public API changes into this PR. It may open only after `//apps:compile`,
`//apps:clippy`, `//apps:leastPrivilegeNamespaces`, and
`//apps:undeclaredSecretSlot` pass, and merge remains approval-gated.

Evidence: aomi-sdk#12, #13, #14, #47, #66, #71, #86, #98, #106.
