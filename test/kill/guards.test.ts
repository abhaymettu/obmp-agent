// Static guards and packaging (UNIFIED-SPEC 4.6, P4): no `obsidian` import anywhere in obmp-agent; the esbuild bundle
// runs through the real bin; the packed package installs and its `obmp-agent` command runs the same CLI.
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { AGENT_PKG, fixture, spawnBin, tmp } from "./helpers.js";

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "dist") continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...sources(p)); else if (/\.(m?[jt]s)$/.test(e.name)) out.push(p);
  }
  return out;
}

describe("obmp-agent guards and packaging", () => {
  it("no `obsidian` import in obmp-agent (src, bin, scripts, test)", () => {
    const files = ["src", "bin", "scripts", "test"].flatMap((d) => sources(path.join(AGENT_PKG, d)));
    expect(files.length).toBeGreaterThan(20);
    const bad = files.filter((f) => /(from\s+|import\s*\(\s*|require\s*\(\s*)['"]obsidian(\/[^'"]*)?['"]/.test(fs.readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
  });

  it("src reaches core only through src/core.ts", () => {
    const files = sources(path.join(AGENT_PKG, "src"));
    const bad = files.filter((f) => !f.endsWith(path.join("src", "core.ts")) && /(from\s+|import\s*\(?\s*)["'][^"']*(upstream\/|@obsidian-mp\/core|core\/src\/)/.test(fs.readFileSync(f, "utf8")));
    expect(bad).toEqual([]);
    expect(fs.readFileSync(path.join(AGENT_PKG, "src", "core.ts"), "utf8")).toContain("../upstream/packages/core/src/");
  });

  it("the esbuild bundle runs through the real bin (help, argv guard, mcp initialize over --vault)", () => {
    const out = tmp("obmp-bundle-");
    fs.mkdirSync(path.join(out, "bin")); fs.mkdirSync(path.join(out, "dist"));
    execFileSync(process.execPath, [path.join(AGENT_PKG, "scripts", "build.mjs"), path.join(out, "dist", "obmp-agent.mjs")], { stdio: "pipe" });
    for (const f of ["obmp-agent.mjs", "guard.mjs"]) fs.copyFileSync(path.join(AGENT_PKG, "bin", f), path.join(out, "bin", f));
    fs.symlinkSync(path.join(AGENT_PKG, "node_modules"), path.join(out, "node_modules"));
    const bin = path.join(out, "bin", "obmp-agent.mjs");
    expect(execFileSync(process.execPath, [bin, "help"], { encoding: "utf8" })).toContain("mount-native");
    const f = fixture({ "a.md": "hi\n" });
    const r = execFileSync(process.execPath, [bin, "mcp", "--vault", f.vault], { input: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "read_file", arguments: { path: "a.md" } } }) + "\n", encoding: "utf8", env: { PATH: process.env.PATH, OBMP_HOME: f.home } });
    expect(JSON.parse(r).result.structuredContent.text).toBe("hi\n");
    let code = 0;
    try { execFileSync(process.execPath, [bin, "add", "x", "#v1.AAAA"], { stdio: "pipe" }); } catch (e) { code = (e as { status: number }).status; }
    expect(code).toBe(11);
  });

  it("the packed package installs and its obmp-agent command runs the CLI", async () => {
    const out = tmp("obmp-pack-"), prefix = path.join(out, "prefix");
    const npm = (args: string[], cwd: string) => execFileSync("npm", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, npm_config_audit: "false", npm_config_fund: "false", npm_config_update_notifier: "false" } });
    // Pack a staged copy (the real package.json, bin and README, a fresh bundle) so the checkout's dist/ stays as it was.
    const stage = path.join(out, "stage");
    fs.mkdirSync(path.join(stage, "dist"), { recursive: true });
    for (const f of ["package.json", "README.md", "LICENSE"]) fs.copyFileSync(path.join(AGENT_PKG, f), path.join(stage, f));
    fs.cpSync(path.join(AGENT_PKG, "bin"), path.join(stage, "bin"), { recursive: true });
    execFileSync(process.execPath, [path.join(AGENT_PKG, "scripts", "build.mjs"), path.join(stage, "dist", "obmp-agent.mjs")], { stdio: "pipe" });
    const tgz = path.join(out, JSON.parse(npm(["pack", "--json", "--ignore-scripts", "--pack-destination", out], stage))[0].filename);
    npm(["install", "-g", "--prefix", prefix, tgz], out);
    const p = spawnBin(["help"], { bin: path.join(prefix, "lib", "node_modules", "obmp-agent", "bin", "obmp-agent.mjs") });
    expect(await p.exit).toBe(0);
    expect(p.out()).toContain("mount-native");
    expect(fs.readlinkSync(path.join(prefix, "bin", "obmp-agent"))).toContain("obmp-agent.mjs");
  }, 180000);
});
