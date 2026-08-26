// Ambient declarations for the Smithers build API used by WORKSPACE.ts and
// PACKAGE.ts in this demo entry. Copied from the repo-root smithers.d.ts;
// see that file and SMITHERS-RUST-NOTES.md for the full-fidelity design.

/**
 * Any Smithers API surface: callable, and every property is another surface.
 */
interface SmithersValue {
  (...args: unknown[]): SmithersValue
  [key: string]: SmithersValue
  [Symbol.iterator](): Iterator<SmithersValue, SmithersValue, unknown>
}

/** The Smithers API entry point. Import as `import { Smithers as S }`. */
declare module "@smthrs/targets" {
  export const Smithers: SmithersValue
}

declare module "@smthrs/*"
declare module "effect/*"
