import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeOpenApiPaths } from "./openapi-normalization.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const contractsDir = resolve(here, "../../contracts");
const apiUrl = process.env.OPENAPI_URL || "http://localhost:5002/openapi.json";
const response = await fetch(apiUrl);
if (!response.ok) {
  throw new Error(`OpenAPI endpoint returned ${response.status} ${response.statusText}: ${apiUrl}`);
}

const spec = await response.json();
const sourceVersion = spec.info?.version;
const version = process.env.OPENAPI_SNAPSHOT_VERSION || sourceVersion;
if (!version || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error(`Set OPENAPI_SNAPSHOT_VERSION to a valid version; received ${String(version)}`);
}

// Development-only routes are intentionally excluded from the client contract.
for (const path of Object.keys(spec.paths || {})) {
  if (path.startsWith("/api/debug/") || path.startsWith("/api/dev/")) delete spec.paths[path];
}
spec.paths = normalizeOpenApiPaths(spec.paths);

// Do not bake the capture machine's localhost URL into the versioned contract.
delete spec.servers;
spec.info = {
  ...spec.info,
  version,
  description:
    "Draft route and method baseline. Generic response entries do not define response payload schemas and must not be treated as a frozen API contract.",
};
spec["x-vyaparsetu-contract"] = {
  status: "draft-route-inventory",
  source: "GET /openapi.json",
  sourceVersion,
  limitations: [
    "Response schemas are not defined.",
    "Authentication and authorization requirements are not represented.",
    "Generic status responses are placeholders.",
    "Path parameters are inferred as strings from Express route names.",
  ],
};

const filename = `openapi-v${version}.json`;
const snapshotPath = resolve(contractsDir, filename);
await mkdir(contractsDir, { recursive: true });
await writeFile(snapshotPath, `${JSON.stringify(spec, null, 2)}\n`);
await writeFile(
  resolve(contractsDir, "current.json"),
  `${JSON.stringify({ version, snapshot: filename, status: "draft-route-inventory" }, null, 2)}\n`,
);
console.log(`Captured ${filename} from ${apiUrl}`);
