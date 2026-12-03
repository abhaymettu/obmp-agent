// The one seam between obmp-agent and Obsidian Multiplayer's core. Everything the agent takes from core comes
// through this file, from the `upstream/` submodule pinned to a public obsidian-multiplayer commit. A core change
// that breaks the agent fails here or in the agent suite, which obsidian-multiplayer's CI runs against its own tree.
export type {
  ClockPort, DiskPort, Engine, EngineEvent, Frontiers, HttpReq, HttpRes, KeyPort, RandomPort, ShareHandle, Socket,
  StorePort, TransportPort,
} from "../upstream/packages/core/src/ports.js";
export { claimLink, createEngine } from "../upstream/packages/core/src/engine.js";
export { parseInvite } from "../upstream/packages/core/src/crypto/obre1.js";
export { H128 } from "../upstream/packages/core/src/crypto/primitives.js";
export { decodeCanonVV, encodeCanonVV, decodeCapCert } from "../upstream/packages/core/src/wire/index.js";
export { b64u, unb64u } from "../upstream/packages/core/src/util/bytes.js";
export { diffAlgo1 } from "../upstream/packages/core/src/disk/algo1.js";
export { CONFIG_DIR, DEFAULT_IGNORES, ignoredByDefault } from "../upstream/packages/core/src/doc/rules.js";
