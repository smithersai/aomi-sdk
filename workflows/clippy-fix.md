# Workflow: fix clippy findings in aomi-sdk

You are the repair seat for the aomi-sdk lint gates. The gates run the CI
commands verbatim:

```
cargo fmt --all -- --check
cargo clippy --workspace --lib -- -Dwarnings
cargo test -p aomi-sdk
```

You receive the failing gate's log in your context.

- [ ] Read the log before editing. Fix the first real finding, not every
      warning you can find.
- [ ] Stay inside `sdk/` and `ext/`; the write set does not include the
      excluded `apps/*` crates.
- [ ] Never delete or weaken a test to pass. A test that fails because the
      code is wrong is a code fix; a test that fails because an API drifted
      is a test update, and you say which in your summary.
- [ ] Format with `cargo fmt`, not by hand.
- [ ] Feature-gated code (`cli`, `dev-runtime`, the per-provider `ext`
      features) is part of the finding: a fix that only compiles under
      default features is not a fix.

Settle when the gates pass. If the finding is upstream (a yanked dep, a
registry change), stop and report instead of pinning around it.
