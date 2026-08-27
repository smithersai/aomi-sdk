# SMITHERS-RUST-NOTES.md

Smithers Factory encoding of aomi-sdk, 2026-08-26. Companion to the
aomi repo's SMITHERS-NOTES.md. Status of every claim: the files in this
repo are design-partner code. The graph either loads or refuses honestly;
nothing is faked.

## What exists in this repo

Full fidelity, refuses at load today:

- `smithers.d.ts`: force's ambient declarations with an Aomi Rust header.
- `WORKSPACE.ts`: `S.Rust.Toolchain` layer plus `toolchains:` list,
  replacing force's runtime/packageManager pair (optimism's pattern).
- `PACKAGE.ts` (root), `sdk/PACKAGE.ts`, `ext/PACKAGE.ts`,
  `apps/PACKAGE.ts`, `.github/PACKAGE.ts`: the full Cargo graph.
- `prompts/clippy-fix.md`, `prompts/dependency-update.md`: the two
  agentic lanes.

Loader status 2026-08-27: the full-fidelity graph loads and executes
through the flows `aomi/cargo-targets` and `aomi/multi-repo` lanes
(`S.Rust.Toolchain`, the `toolchains` Workspace key, package-mode
`S.Cargo.*`, `S.LocalRepository`). The `demo/loadable/` entry that stood
in for it while the loader refused was removed the same day: the loader
now treats an undeclared nested `WORKSPACE.ts` as a refusal, and the
entry had no purpose once the root graph loaded.

Exact refusal, captured 2026-08-26 from the repo root (historical):

```
$ node /Users/williamcory/flows/flows/packages/build-cli/src/main.js query '//...'
code: query_failed
message: "module_import_failed: evaluating the workspace's declaration modules failed: S.Cargo.Fetch is not a function"

$ node /Users/williamcory/flows/flows/packages/build-cli/src/main.js graph '//...'
code: graph_failed
message: "module_import_failed: evaluating the workspace's declaration modules failed: S.Cargo.Fetch is not a function"
```

The loadable entry, captured the same day from the since-removed
`demo/loadable/`:

```
targets[6]: //:buildCli (Shell.Build), //:clippy, //:fmt, //:test
  (Shell.Test), //:prePush (Suite), //:srcs (Filegroup)
edges[9]: test -gates-> clippy, test -gates-> fmt, * -data-> srcs,
  prePush -deps-> clippy/fmt/test
```

## PR-history-mined capability and contract lanes

Added 2026-08-27 from the 632-PR synthesis, while preserving the honest
`S.Cargo.Fetch` loader refusal above:

- `//apps:leastPrivilegeNamespaces` runs
  `scripts/check_namespaces.py` as an `S.Shell.Test`. It parses the 35 app
  manifests and reports 19 read-only crates that still declare `evm-core`.
  `//apps:narrowNamespaces` is the payload-scoped `S.Agent.Diff` fix lane,
  gated by `//apps:compile`. Evidence: aomi-sdk#12, #13, #14, #66, #71, #86.
- `//apps:undeclaredSecretSlot` runs
  `scripts/check_secret_slots.py` as an `S.Shell.Test`. It resolves named
  constants passed to `env::var` and reports the Polymarket private-key reads
  that have no `Secret::new` slot. `//apps:declareSecretSlots` is gated by
  `//apps:compile` and `//apps:clippy`. Evidence: aomi-sdk#47, #87.
- `//apps:capabilitySweep` is the approval-gated `S.Agent.Pr` batch lane. It
  cannot open until compile, clippy, and both capability lints are green.
  Evidence: aomi-sdk#12-#14, #47, #66, #71, #86, #98, #106.
- `//:manifestCapability` carries a new `DynManifest` block through the SDK
  wire type, FFI, every struct literal, the dylib validator, docs, one
  reference app, and the SDK version. Its gates are `//:sdkVersionBump`,
  `//sdk:test`, `//sdk:testCli`, `//apps:compile`, and `//sdk:clippy`.
  Evidence: aomi-sdk#84, #85, #87, #88, #98, #105, #108, #109.
- `//:deployCliWireField` is the captured-payload recipe. Its deterministic
  `//:wireShapeAliases` gate parses deploy `Deserialize` structs and requires
  every multi-word field to accept both snake_case and camelCase. Evidence:
  aomi-sdk#83, #94, #95, #96, #97, #101, #103, #107.

Two mined target defects were also verified and fixed. `//ext:syncClients`
now calls a real `gen-client --all --force` mode that discovers each canonical
`ext/specs/*.yaml`; previously `GenClientArgs` rejected `--all` before any
generation. The release ordering defect (the `apps-v*` tag pushed in
`resolve` before either cross-target build, and `--clobber` rewriting an
"immutable" release's assets) was fixed in the hand-written
`release-plugins.yml`; that file has since been replaced by the
`//.github:releasePlugins` generator declaration, which must express the
same order (tag only in `release`, after both matrix builds; an existing
release is a hard failure). Evidence: aomi-sdk#30, #108 and the live tree
findings in the synthesis.

## Constructs and attrs used

Implemented before the Cargo surface landed (what the removed
`demo/loadable/` entry was limited to):

- `S.Shell.Test({ command, data, gates, sandbox })`
- `S.Shell.Build({ command, data, outDirs, sandbox })`
- `S.Filegroup`, `S.Suite`, `S.Host({ bins })`, `S.Host.bin`
- `S.Workspace` with the loader-required `runtime`, `packageManager`,
  `nodeModules` (meaningless for Cargo; that requirement is why
  `toolchains` is proposed).

Proposed (used in the full-fidelity files, each specified in one line):

- `S.Rust.Toolchain({ workspace, channel })`: workspace toolchain layer;
  version is declared text because this repo has no rust-toolchain.toml
  (CI pins 1.91). optimism's form takes `toolchain:`/`lockfile:` files.
- `Workspace(..., { toolchains: [...] })`: layer list generalizing
  force's `runtime`/`packageManager` for non-JS repos. optimism agrees.
- `S.Cargo.Fetch({ workspace, outFiles, outDirs, sandbox })`: the
  network step as a declared dynamic resource: `cargo fetch` (or
  `cargo generate-lockfile && cargo fetch`) whose deliverables are
  `Cargo.lock` and the vendored registry. The only network-enabled cargo
  target in the graph.
- `S.Cargo.Build({ workspace | package | crates, features, bins, lib,
  locked, offline, profile, data, outDirs })`: wraps `cargo build`.
  Keyed per crate (see Content keys). Never replaces cargo.
- `S.Cargo.Test({ package | workspace | crates, features, bins, noRun,
  locked, offline, data })`: wraps `cargo test` (plain, not nextest;
  this repo has no nextest config).
- `S.Cargo.Clippy({ workspace | package | crates, lib, allFeatures,
  denyWarnings, locked, offline, data })`: wraps `cargo clippy`,
  `-- -Dwarnings` when `denyWarnings`.
- `S.Cargo.Fmt({ workspace | crates, data, changes })`: rustfmt;
  `changes` licenses `--write`.
- `S.Cargo.Doc({ workspace, locked, offline, data, outDirs })`: wraps
  `cargo doc`.
- `S.Cargo.AppSet({ manifests, metadata })`: a crate set computed from
  manifest globs, filterable by `[package.metadata]`; settles to the
  same set type as `S.Go.Packages` and `S.ImportClosure`, so
  `S.Files.difference` composes (optimism's set-algebra contract).
- `locked: true, offline: true` attrs: static dependents run
  `--locked --offline` against the fetch resource's deliverables. Every
  target with a `data` edge on `//sdk:fetch` carries both; `S.Cargo.Fmt`
  is the one cargo target that does not, because rustfmt never resolves
  dependencies.
- `bins: [...]` on a Shell target accepting a build target as a tool edge
  (`bin: sdk.buildCli`): optimism's linter-binary pattern, not yet in
  the loader's `Reference.Tool` union.

## Content keys

Chosen caching model: **static per-crate targets, keyed on content, with
`cargo fetch` as the single opaque dynamic resource.** The two rejected
options:

- *One opaque dynamic target for everything* (cache only verdict and
  declared deliverables): correct but useless: any source edit rebuilds
  all 35 app crates, and CI's changed-app detection is exactly the
  workaround this model makes unnecessary.
- *Unstable unit graphs* (re-derive per-crate targets from
  `cargo metadata` on every plan): the plan stops being static, which
  breaks the factory rule that every workflow has a static plan.

A cargo target's key is:

1. The crate set (`workspace`, `package`, or an `S.Cargo.AppSet` result).
2. The profile (`dev` default, `release` for the plugin builds) and the
   target triple when crossed (the two release triples).
3. The feature set (`cli`, `dev-runtime`, per-provider `aomi-ext`
   features, `allFeatures`).
4. The sources reachable from each crate's manifest in `cargo metadata`
   (path dependencies: `aomi-sdk`, `aomi-ext` for the apps).
5. The relevant `Cargo.lock` dependency slice: here the lockfile is the
   fetch resource's output, so the edge is `data: [sdk.fetch]` and the
   slice key is the lockfile content digest.
6. The toolchain version (`channel: "1.91"`).
7. Declared cargo-readable environment (`CARGO_HOME` pinned to
   `//.cargo-home` by the compile driver) and `build.rs` inputs: this
   repo has zero `build.rs` files, so no build-script key material
   exists; apps keep a CI path filter for `apps/*/build.rs` that the
   graph would turn into an input edge the day one appears.
8. `target/` is always excluded from sources (glob negation).

Set algebra for crate sets: `S.Cargo.AppSet({ manifests })` produces a
set; `S.Files.difference(all, skipped)` subtracts the
`[package.metadata.aomi] skip = true` crates: the same operator
optimism applies to Go package sets. Union and intersection are the same
surface's other two operators, unexercised here (nothing needs them yet).
The `skip` key is the compile driver's existing opt-out, not a proposed
one: `sdk/bin/build/compile/mod.rs` parses
`package.metadata.aomi.skip` off every `apps/*/Cargo.toml`
(`AppManifest::parse`, defaulting to false) and prints `[SKIP]` for the
crates that set it. No app crate sets it today, so the subtracted set is
empty and the difference is exercised only as the operator under
review.

Composition with cargo incremental: the Smithers result cache sits above
cargo's. A cache hit materializes the declared deliverables (the cdylib,
the CLI binaries, `Cargo.lock`) without invoking cargo. A miss runs
cargo once per crate set; cargo's own incremental compilation then
applies inside `target/`, which is a scratch path outside the keyed
inputs. The two never disagree because `target/` is never key material.

## Edges

- `data: [srcs, sdk.fetch]`: source and lockfile materialization.
- `bin: sdk.buildCli` on `syncClients`, `pluginsLinux`, `pluginsDarwin`:
  the SDK's own CLI as a tool edge (generator identity is key material).
- `gates: [sdk.build, sdk.test, sdk.clippy]` on `dependencyUpdate`;
  `gates: [sdk.clippy, sdk.test]` on `clippyFix`: proof before the
  outward action.
- `approval: "required"` on `publishSdk` and `dependencyUpdate`: crates.io
  and GitHub are outward.
- `sandbox: { network: true }` only on `sdk.fetch` and `publishSdk`.
  Everything else is confined.

## Non-hermeticity model

`cargo fetch` is the network-enabled dynamic resource (workflow
recursion): one workflow produces the lockfile and vendored registry;
static dependents consume them with `--locked --offline`. This is the
factory's node_modules rule applied to Cargo, and it fits this repo
especially well because the lockfile is gitignored: a library's
lockfile is not API, so making it a cached build output is honest
instead of lossy. Apps are excluded from the root workspace, so each app
is its own lockfile domain; `aomi-build compile` already pins
`CARGO_HOME` to the repo's `.cargo-home`, which the fetch resource
declares as its output directory.

build.rs and proc macros: this repo has no build scripts. Proc macros
(`serde`, `schemars` derives) run on the host at compile time and can do
arbitrary IO in principle; under the default sandbox (no network) a
proc macro that tried network access would fail loudly, which is the
desired behavior. No proc-macro sandbox exceptions are declared.

Cross-language bindings: none exist here (no wasm-bindgen, napi-rs,
uniffi, typeshare; plugins are dlopen'd cdylibs with a hand-rolled FFI).
The rule for when they arrive: binding outputs key only their consumers.
A typeshare/typescript generation step would be a `S.Generate` whose
`changes` name the TS tree, so an `.rs` edit re-keys the binding target
and its TS dependents, and nothing else in the TS graph. The
`@aomi-labs/service` TS twin in the aomi repo is hand-written today, so
no such edge exists yet.

## Concrete cargo commands and config (ground truth)

From `.github/workflows/ci.yml`, `release-plugins.yml`, AGENTS.md, and
`sdk/bin/build/compile/mod.rs`:

- `cargo fmt --all -- --check`
- `cargo clippy --workspace --lib -- -Dwarnings`
- `cargo test -p aomi-sdk`
- `cargo build -p aomi-sdk --features cli --bin aomi-build`
- `cargo test -p aomi-sdk --features cli --bin aomi-build`
- `cargo build -p aomi-sdk --features dev-runtime --bin aomi-run`
- `cargo run -p aomi-sdk --features cli --bin aomi-build -- compile`
  (which itself runs, per app: `cargo build --lib --manifest-path
  apps/<app>/Cargo.toml --target-dir <repo>/target [--release] [--target
  <triple>]` with `CARGO_HOME=<repo>/.cargo-home`, then copies the
  cdylib to `plugins/<name>.{so,dylib}` and dlopen-validates it)
- `cargo publish -p aomi-sdk [--dry-run]`
- Toolchain: stable 1.91 via `dtolnay/rust-toolchain`; components
  clippy, rustfmt. Release triples `x86_64-unknown-linux-gnu`,
  `aarch64-apple-darwin`. No nextest, no cargo-deny, no rustfmt/clippy
  config files, no Cross.toml.

## Current vs proposed API (loader reality, 2026-08-26)

Implemented in `@smthrs/targets` today for package mode: the Shell
flavors, Generate, Materialize, Clean, Suite, Alias, Filegroup,
ImportClosure, Test, Bundler.Rspack.*, Agent.Lint/Diff/Pr, Git.Commit,
Github.Setup/Workflow/CiGen/Pr, Memory.Retain: every declaration
loads; execution exists for the Shell/Generate core and refuses with
typed `NotImplemented` elsewhere. The Cargo namespace that exists in the
package (`Cargo.Fmt/Clippy/Test` with `{allTargets, locked,
denyWarnings}` attrs and `RustToolchain.Pinned`) is BUILD-era and does
not match the crate-set surface; the proposed `S.Cargo.*` above is the
design-partner encoding. `S.Agent.Pr` in the current schema takes no
`secrets`/`sandbox` attrs (optimism's `updateReth` declares both; we
dropped them here and recorded the delta below).

## optimism: agreements and changes

Agreements (same construct, same semantics):

- `toolchains: [...]` on the Workspace replacing runtime/packageManager.
- `S.Rust.Toolchain` as the layer; per-crate keying on the resolved
  dependency graph.
- `S.Cargo.Build/Clippy/Fmt` rule names; `S.Generate` for committed
  codegen; agent PRs gated on build/test/clippy with `maxRounds` and
  `approval: "required"`.
- Build targets as tool edges (`bin: <binary target>`).

Changes (deltas, with reasons):

- optimism passes `lockfile:` and `toolchain:` files to the toolchain
  layer; this repo has neither, so the layer takes `channel: "1.91"`
  and the lockfile moves to the fetch resource's outputs.
- optimism expresses feature-gated regeneration through
  `S.Generate({ command: "cargo build ... --features ..." })`; here
  features are first-class (`features: [...]` on `S.Cargo.Build/Test`)
  because `aomi-build`/`aomi-run` are `required-features` bins: they
  are build products, not codegen side effects.
- optimism's `S.Cargo.Nextest` becomes `S.Cargo.Test`: this repo has no
  nextest config and runs plain `cargo test`.
- Added `S.Cargo.Fetch`, `S.Cargo.AppSet`, `S.Cargo.Doc`, and the
  `locked`/`offline` attrs; optimism had no fetch model and no crate-set
  surface.
- Dropped `secrets`/`sandbox` from `S.Agent.Pr` usage to match the
  current schema; optimism's `updateReth` still declares them.

## Failure modes (chosen model)

- Registry or network outage: only `sdk.fetch` fails; every static
  target keeps its last cache entry. CI degrades to "cannot relock,"
  never to "cannot build."
- Crates.io yank: the next fetch re-locks and fails loudly; committed
  code still builds from cache.
- `cargo metadata` drift (a new path dep): the key changes, one re-run,
  no stale hits: metadata is evaluated at plan time.
- Host toolchain mismatch (no 1.91 installed): rustup installs it at the
  toolchain layer; failure is at fetch/build start with the channel in
  the message, not mid-compile.
- Opaque-registry risk accepted: a compromised crate enters through the
  fetch verdict like it enters `pnpm install` today; mitigations
  (cargo-deny, SBOM) would be additional gated targets, not key changes.

## Ranked open questions

1. **Does the Workspace schema grow `toolchains`, or must every
   workspace fake a JS runtime?** Blocking: the full-fidelity files
   cannot load until this lands. Highest impact for Thursday.
2. **`S.Cargo.Fetch` and the `locked`/`offline` attrs**: is the
   fetch-as-resource model the blessed non-hermeticity pattern, or does
   the factory want vendoring (`cargo vendor`) as the deliverable?
3. **Build targets as tool edges** (`bin: sdk.buildCli`): needs
   `Reference.Tool` to admit target values; optimism depends on the same
   gap.
4. **`S.Cargo.AppSet` set algebra**: is `S.Files.difference` over crate
   sets the intended operator, or a typed `S.Cargo.difference`?
5. **Feature/profile attrs on Cargo rules**: optimism avoided them;
   this repo cannot. One of the two encodings should converge.
6. **Agent.Pr secrets/sandbox**: restore the attrs (optimism's form) or
   migrate optimism to the schema form?
