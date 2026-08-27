# Workflow: declare one app's secret slots

For the requested app, make every credential read visible in `DynManifest` and
resolve it through the SDK secret context. This is the host activation contract
introduced in aomi-sdk PR #47 and enforced for required secrets in PR #87.

Work in this order:

1. Find credential reads under `apps/<app>/src/**/*.rs`, including constants
   passed to `env::var`.
2. Add one `Secret::new` declaration per credential in `src/lib.rs`, with a
   precise description and the narrowest defensible `required` value, then add
   those constants to the macro's `secrets = [...]` list.
3. Replace bare environment reads in runtime tool/client code with
   `aomi_sdk::resolve_secret_value`, preserving explicit argument precedence and
   operator/test-only behavior.
4. Add a focused helper test when resolution order changes.

Do not expose secret values, broaden namespaces, edit another app, or manually
thread wallet callback artifacts. The change settles only when
`//apps:compile` and `//apps:clippy` pass.

Evidence: aomi-sdk#47, #87; live audit: Polymarket private-key reads.
