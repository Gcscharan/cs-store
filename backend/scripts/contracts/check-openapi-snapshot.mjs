import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normalizeOpenApiPaths } from "./openapi-normalization.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const contractsDir = resolve(here, "../../contracts");
const current = JSON.parse(await readFile(resolve(contractsDir, "current.json"), "utf8"));
const snapshot = JSON.parse(await readFile(resolve(contractsDir, current.snapshot), "utf8"));
const apiUrl = process.env.OPENAPI_URL || "http://localhost:5002/openapi.json";
const response = await fetch(apiUrl);
if (!response.ok) {
  throw new Error(`OpenAPI endpoint returned ${response.status} ${response.statusText}: ${apiUrl}`);
}
const actual = await response.json();

function routeOperations(spec) {
  const verbs = new Set(["get", "post", "put", "patch", "delete", "options", "head", "trace"]);
  return Object.entries(spec.paths || {})
    .flatMap(([path, operations]) => Object.keys(operations)
      .filter((method) => verbs.has(method.toLowerCase()))
      .map((method) => `${method.toUpperCase()} ${path}`))
    .sort();
}

const expected = routeOperations(snapshot);
const receivedSpec = structuredClone(actual);
for (const path of Object.keys(receivedSpec.paths || {})) {
  if (path.startsWith("/api/debug/") || path.startsWith("/api/dev/")) delete receivedSpec.paths[path];
}
receivedSpec.paths = normalizeOpenApiPaths(receivedSpec.paths);
const received = routeOperations(receivedSpec);
const expectedSet = new Set(expected);
const receivedSet = new Set(received);
const added = received.filter((entry) => !expectedSet.has(entry));
const removed = expected.filter((entry) => !receivedSet.has(entry));

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
  }
  return value;
}

const expectedPaths = JSON.stringify(stable(normalizeOpenApiPaths(snapshot.paths || {})));
const receivedPaths = JSON.stringify(stable(receivedSpec.paths || {}));
const changed = expectedPaths === receivedPaths ? [] : [...new Set([
  ...Object.keys(snapshot.paths || {}),
  ...Object.keys(receivedSpec.paths || {}),
])].filter((path) => JSON.stringify(stable(snapshot.paths?.[path])) !== JSON.stringify(stable(receivedSpec.paths?.[path])));

if (added.length || removed.length || changed.length) {
  console.error(`OpenAPI paths differ from snapshot v${current.version}.`);
  if (added.length) console.error(`Added operations:\n  ${added.join("\n  ")}`);
  if (removed.length) console.error(`Removed operations:\n  ${removed.join("\n  ")}`);
  if (changed.length) console.error(`Changed path definitions (responses/security/parameters included):\n  ${changed.join("\n  ")}`);
  console.error("Review the API change, update schemas, then capture a new versioned snapshot.");
  process.exitCode = 1;
} else {
  console.log(`OpenAPI path definitions match snapshot v${current.version} (${expected.length} operations).`);
  console.log("The current snapshot has generic response placeholders, so payload compatibility is not yet covered.");
}
