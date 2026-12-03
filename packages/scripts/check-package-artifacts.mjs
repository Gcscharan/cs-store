import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packagesRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workspace = JSON.parse(await readFile(resolve(packagesRoot, "package.json"), "utf8"));
const manifests = await Promise.all(workspace.workspaces.map(async (directory) => {
  const path = resolve(packagesRoot, directory, "package.json");
  return { directory, path, manifest: JSON.parse(await readFile(path, "utf8")) };
}));
const packagesByName = new Map(manifests.map(({ manifest }) => [manifest.name, manifest]));
const versionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

function satisfiesReleaseRange(range, version) {
  const parsed = range?.match(/^(\^|~)?(\d+)\.(\d+)\.(\d+)$/);
  const current = version?.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!parsed || !current) return false;
  const [, operator = "", majorText, minorText, patchText] = parsed;
  const [, currentMajor, currentMinor, currentPatch] = current;
  const major = Number(majorText);
  const minor = Number(minorText);
  const patch = Number(patchText);
  const actualMajor = Number(currentMajor);
  const actualMinor = Number(currentMinor);
  const actualPatch = Number(currentPatch);
  if (!operator) return actualMajor === major && actualMinor === minor && actualPatch === patch;
  if (operator === "~") return actualMajor === major && actualMinor === minor && actualPatch >= patch;
  if (major > 0) return actualMajor === major && (actualMinor > minor || (actualMinor === minor && actualPatch >= patch));
  if (minor > 0) return actualMajor === 0 && actualMinor === minor && actualPatch >= patch;
  return actualMajor === 0 && actualMinor === 0 && actualPatch === patch;
}

function collectExportTargets(value, targets = []) {
  if (typeof value === "string" && value.startsWith("./")) targets.push(value.slice(2));
  else if (value && typeof value === "object") {
    for (const child of Object.values(value)) collectExportTargets(child, targets);
  }
  return targets;
}

let failures = 0;
for (const { manifest } of manifests) {
  const label = `${manifest.name}@${manifest.version}`;
  const problems = [];
  if (!/^@[^/]+\/[^/]+$/.test(manifest.name || "")) problems.push("package name must be scoped");
  if (!versionPattern.test(manifest.version || "")) problems.push("version must be a valid numeric semver version");

  for (const [dependency, range] of Object.entries(manifest.dependencies || {})) {
    const local = packagesByName.get(dependency);
    if (!local) continue;
    if (!satisfiesReleaseRange(range, local.version)) {
      problems.push(`internal dependency ${dependency}@${range} does not declare a compatible range for workspace version ${local.version}`);
    }
  }

  const packed = JSON.parse(execFileSync("npm", [
    "pack", "--dry-run", "--ignore-scripts", "--json", "--workspace", manifest.name,
  ], { cwd: packagesRoot, encoding: "utf8" }));
  const packedFiles = new Set((packed[0]?.files || []).map(({ path }) => path));
  const entrypoints = new Set([
    manifest.main,
    manifest.module,
    manifest.types,
    manifest.typings,
    ...collectExportTargets(manifest.exports),
  ].filter(Boolean).map((path) => path.replace(/^\.\//, "")));

  for (const entrypoint of entrypoints) {
    if (!packedFiles.has(entrypoint)) problems.push(`package artifact is missing declared entry point ${entrypoint}`);
  }
  if (!manifest.exports || Object.keys(manifest.exports).length === 0) problems.push("exports map is required");

  if (problems.length) {
    failures++;
    console.error(`${label}:\n  ${problems.join("\n  ")}`);
  } else {
    console.log(`${label}: ${entrypoints.size} declared entry points present in ${packed[0].files.length} packed files`);
  }
}

if (failures) process.exitCode = 1;
else console.log(`All ${manifests.length} shared package artifacts passed metadata and entry-point checks.`);
