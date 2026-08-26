# Workflow: update dependencies and prove the tree

Update one dependency (or one related family) across the workspace and the
app crates, then prove the tree before opening a PR.

- [ ] Pick the smallest coherent unit: one crate and its reverse
      dependencies, not the whole tree.
- [ ] Edit the manifests (`Cargo.toml` files). The lockfile is a build
      output in this repo; regenerate it with `cargo generate-lockfile`
      (or the fetch workflow) instead of hand-editing it.
- [ ] Respect MSRV: the workspace declares `rust-version = "1.91"` and CI
      pins 1.91. A dependency release that requires a newer toolchain is
      out of scope; note it and pick the newest compatible version.
- [ ] Prove, in order: `cargo build --workspace`, `cargo test -p aomi-sdk`,
      `cargo clippy --workspace --lib -- -Dwarnings`. Fix what the bump
      breaks; the gates re-run after every fix round.
- [ ] Check the plugin release contract: if the bump changes `aomi-sdk`'s
      public ABI, `scripts/check_release_sdk.py` semantics apply — a
      plugin built against an SDK the host cannot load must not ship. Say
      so in the PR body when relevant.

Settle by opening a pull request titled `chore: bump <crate> to <version>`.
If no compatible version exists, settle with no PR and report why.
