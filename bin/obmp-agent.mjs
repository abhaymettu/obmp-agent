#!/usr/bin/env node
// obmp-agent entry. The argv secret guard runs before the CLI module (and anything that could open a socket) loads.
// An installed package carries only the bundle (dist/); a checkout runs its TypeScript source, so an edit there never
// meets a stale bundle.
import { existsSync } from "node:fs";
import { argvGuardOrExit } from "./guard.mjs";
argvGuardOrExit(process.argv.slice(2));
const source = new URL("../src/cli/run.ts", import.meta.url);
let run;
if (existsSync(source)) {
  await import("./hooks.mjs");
  ({ run } = await import(source.href));
} else {
  ({ run } = await import(new URL("../dist/obmp-agent.mjs", import.meta.url).href));
}
process.exit(await run());
