/** Schriftdateien als Data-Module von Wrangler (Regel `Data` für `**\/*.woff2`). */
declare module '*.woff2' {
  const data: ArrayBuffer;
  export default data;
}
