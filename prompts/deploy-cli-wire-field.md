# Recipe: extend the deploy CLI wire contract

Use the supplied failing JSON payload as the contract fixture, then make the
smallest deploy/activate CLI change that accepts it. The rule is that backend
snake_case and Builder camelCase are both valid on deploy wire responses; PRs
#94-#96 showed that a successful activation can otherwise fail during decode
and never reach local state.

Work in this order:

1. Add or adjust the field in `sdk/bin/build/deploy/types.rs`. Preserve the
   snake_case `.aomi/deployment.json` shape and add serde aliases for the other
   wire casing.
2. Seed the exact payload into the focused test under
   `sdk/bin/build/deploy/tests/` before changing parsing behavior.
3. If the payload requires a flag, update the matching `cli/<verb>.rs` parser,
   `main.rs`, and the resolution order documented by `--help`.
4. Update only the affected flag or environment tables in `docs/aomi-build.md`,
   `docs/community-deployment.md`, and `README.md`.

Do not invent fields absent from the captured payload, change activation
authorization, alter plaintext-token handling, or perform a live staging
activation. The change settles only when `//sdk:testCli`, `//sdk:clippy`, and
`//:wireShapeAliases` pass.

Evidence: aomi-sdk#83, #94, #95, #96, #97, #101, #103, #107.
