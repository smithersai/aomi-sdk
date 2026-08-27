# Workflow: narrow one app's host namespaces

For the requested app, declare only the host namespaces its tools actually use.
The source rule is least privilege: a read-only app must not inherit EVM signing
or an SVM write lane from a scaffold default (aomi-sdk PRs #12-#14 and #66).

Work in this order:

1. Read every Rust source under `apps/<app>/src/` and identify concrete routed
   steps or execution verbs (`stage_tx`, commit calls, EVM message signing, or
   SVM stage/commit calls).
2. Reduce only that app's `namespaces = [...]` entry to the required set. An
   empty list is valid; Molinar is the reference.
3. Update the same `src/lib.rs` PREAMBLE only when it claims a removed host
   capability. Preserve route hints and callback artifacts exactly.

Do not edit tool implementations, other apps, secret declarations, or replace a
routed wallet step with an ad hoc call. The change settles only when
`//apps:compile` passes, which re-checks exported tool-name collisions.

Evidence: aomi-sdk#12, #13, #14, #66, #71, #86; live audit: 19 apps.
