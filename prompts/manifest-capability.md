# Recipe: add an SDK manifest capability

Add the requested host-enforced capability to `DynManifest` as one coherent
public SDK change. This rule comes from the SDK compatibility contract and the
struct-literal breakage in aomi-sdk PRs #84 and #85.

Work in this order:

1. Add the serde wire type in `sdk/src/` and re-export it from `sdk/src/lib.rs`.
   Optional capabilities use `Option<T>` and the corresponding `DynAomiApp`
   method defaults to `None`; a required public field requires a major version.
2. Extend the existing optional-block arm in `sdk/src/ffi.rs`. Do not add a
   combinatorial macro arm.
3. Update every `DynManifest` struct literal, including
   `sdk/tests/compile_shapes.rs`, `sdk/tests/manifest.rs`, and the tests in
   `sdk/bin/build/compile/validate.rs`.
4. Teach `sdk/bin/build/compile/validate.rs` and `aomi-build manifest --lib` to
   read the block back from the built dylib.
5. Bump `sdk/Cargo.toml`, update the compatibility and feature docs, and wire
   exactly the requested reference app.

Do not publish, edit unrelated app crates, weaken FFI validation, or hand-wave a
missing struct literal with a default. The change settles only when
`//:sdkVersionBump`, `//sdk:test`, `//sdk:testCli`, `//apps:compile`, and
`//sdk:clippy` pass.

Evidence: aomi-sdk#84, #85, #87, #88, #98, #105, #108, #109.
