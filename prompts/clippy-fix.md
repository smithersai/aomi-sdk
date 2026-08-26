# Workflow: fix clippy findings

`cargo clippy --workspace --lib -- -Dwarnings` is red. Make it green with
the smallest edits that keep the public API and the plugin ABI stable.

- [ ] Run clippy first and read every finding. Fix findings, not style
      preferences.
- [ ] Stay inside `**/*.rs`. Do not edit generated clients under
      `ext/src/`; a finding there means the spec or the generator changed,
      and the fix is `aomi-build gen-client` regeneration, not a hand edit.
- [ ] Never `#[allow]` a lint to silence it. If a finding is genuinely a
      false positive, stop and report it instead.
- [ ] Keep `lib.rs` / `client.rs` / `tool.rs` responsibilities where the
      repo puts them (see AGENTS.md).
- [ ] After each edit, re-run clippy and `cargo test -p aomi-sdk`. Both
      gates must be green to settle.

If a finding requires an API change in `aomi-sdk` that would break host
compatibility (docs/sdk-version-compatibility.md), stop and report it
rather than settling red.
