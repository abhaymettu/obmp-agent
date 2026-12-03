// Bundle the CLI (and core, from upstream/ through src/core.ts) into dist/obmp-agent.mjs exporting run()
// (UNIFIED-SPEC 4.6: core bundled by esbuild). loro-crdt stays external: its Node build loads a .wasm file beside its
// own module, so it is the one runtime dependency. dist/obmp-agent.mjs is committed so `npm install -g github:...`
// needs no build step; CI fails if it differs from a fresh build of the tree.
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
await esbuild.build({
  entryPoints: [here("../src/cli/run.ts")],
  outfile: process.argv[2] ?? here("../dist/obmp-agent.mjs"),
  absWorkingDir: here(".."),
  bundle: true, platform: "node", format: "esm", target: "node22",
  external: ["loro-crdt"],
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  legalComments: "none", logLevel: "warning",
});
console.log(`built ${process.argv[2] ?? "dist/obmp-agent.mjs"}`);
