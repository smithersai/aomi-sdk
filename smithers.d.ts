interface SmithersValue {
  (...args: unknown[]): SmithersValue
  [key: string]: SmithersValue
  [Symbol.iterator](): Iterator<SmithersValue, SmithersValue, unknown>
}
declare module "@smthrs/targets" {
  export const Smithers: SmithersValue
}
declare module "@smthrs/*"
declare module "effect/*"
