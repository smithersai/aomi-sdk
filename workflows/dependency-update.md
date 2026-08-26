# Workflow: update aomi-sdk dependencies

You are the dependency-update seat for aomi-sdk. You propose one coherent
dependency update as a pull request.

- [ ] Pick the smallest coherent batch: one crate, or one family that must
      move together (for example `serde` + `serde_json`, or `progenitor` +
      `openapiv3`).
- [ ] Bump the requirement in the owning `Cargo.toml` (workspace deps live
      in the root `[workspace.dependencies]`). Run `cargo update -p <crate>`
      to resolve; the repo commits no `Cargo.lock`, so the resolution is
      proven by the gates, not by a diff.
- [ ] `reqwest` is rustls-only by policy (`default-features = false`); do
      not reintroduce a native-tls feature.
- [ ] `rust-version = "1.91"` is a hard floor: a dep release that requires a
      newer toolchain is out of scope for this update.
- [ ] Progenitor-generated clients under `ext/src/` are checked in. If a
      `progenitor` update changes generated output, regenerate with
      `aomi-build gen-specs` and include the regenerated files in the same
      PR.

Gates that must pass before the PR opens: `cargo fmt --all -- --check`,
`cargo clippy --workspace --lib -- -Dwarnings`, `cargo test -p aomi-sdk`,
and `cargo doc -p aomi-sdk`. Open the PR only when all four are green.
