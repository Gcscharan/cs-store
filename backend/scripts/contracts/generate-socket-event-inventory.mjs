import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const backendRoot = resolve(here, "../..");
const repoRoot = resolve(backendRoot, "..");
const require = createRequire(import.meta.url);
const ts = require(require.resolve("typescript", { paths: [backendRoot, repoRoot] }));
const roots = ["backend/src", "frontend/src", "apps/customer-app/src"];
const lifecycleEvents = new Set(["connect", "disconnect", "connect_error", "reconnect", "reconnect_attempt", "reconnect_error", "reconnect_failed"]);

function filesUnder(root) {
  const output = execFileSync("rg", ["--files", root], { cwd: repoRoot, encoding: "utf8" });
  return output.split(/\r?\n/).filter(Boolean).filter((path) => /\.(ts|tsx)$/.test(path))
    .filter((path) => !/(^|\/)(__tests__|tests|__mocks__)(\/|$)/.test(path))
    .filter((path) => !/(^|\/)scripts(\/|$)/.test(path))
    .filter((path) => !/\.(test|spec)\.(ts|tsx)$/.test(path));
}

const inputFiles = roots.flatMap(filesUnder);
const sourceFiles = new Map();
const constantStrings = new Map();
for (const file of inputFiles) {
  const text = await readFile(resolve(repoRoot, file), "utf8");
  const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  sourceFiles.set(file, { text, sourceFile });
  function collectConstants(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer && (ts.isStringLiteralLike(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))) {
      const values = constantStrings.get(node.name.text) || new Set();
      values.add(node.initializer.text);
      constantStrings.set(node.name.text, values);
    }
    ts.forEachChild(node, collectConstants);
  }
  collectConstants(sourceFile);
}

function stringLeaves(node, sourceFile) {
  if (ts.isStringLiteralLike(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isConditionalExpression(node)) {
    return [...stringLeaves(node.whenTrue, sourceFile), ...stringLeaves(node.whenFalse, sourceFile)];
  }
  if (ts.isIdentifier(node)) {
    const declarations = [];
    function find(current) {
      if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name) && current.name.text === node.text && current.initializer) {
        declarations.push(current);
      }
      ts.forEachChild(current, find);
    }
    find(sourceFile);
    const declaration = declarations.at(-1);
    if (declaration) return stringLeaves(declaration.initializer, sourceFile);
    const values = constantStrings.get(node.text);
    return values?.size === 1 ? [...values] : [`<dynamic:${node.text}>`];
  }
  return [`<dynamic:${node.getText(sourceFile)}>`];
}

function roomFor(call, sourceFile) {
  const receiver = call.expression.expression;
  if (ts.isCallExpression(receiver) && ts.isPropertyAccessExpression(receiver.expression) && receiver.expression.name.text === "to") {
    return receiver.arguments[0]?.getText(sourceFile) || "<dynamic>";
  }
  return "direct socket";
}

function objectKeys(node, sourceFile) {
  if (!node) return "no payload";
  if (ts.isObjectLiteralExpression(node)) {
    return node.properties.map((property) => {
      if (ts.isPropertyAssignment(property) || ts.isMethodDeclaration(property) || ts.isGetAccessor(property) || ts.isSetAccessor(property)) {
        return property.name.getText(sourceFile);
      }
      if (ts.isSpreadAssignment(property)) return `...${property.expression.getText(sourceFile)}`;
      return property.getText(sourceFile);
    }).join(", ") || "empty object";
  }
  if (ts.isIdentifier(node)) {
    const declarations = [];
    function find(current) {
      if (ts.isVariableDeclaration(current) && ts.isIdentifier(current.name) && current.name.text === node.text && current.initializer && current.pos < node.pos) declarations.push(current);
      ts.forEachChild(current, find);
    }
    find(sourceFile);
    const declaration = declarations.at(-1);
    if (declaration?.initializer && ts.isObjectLiteralExpression(declaration.initializer)) return objectKeys(declaration.initializer, sourceFile);
    if (declaration?.type && ts.isTypeReferenceNode(declaration.type)) return `${node.text}: ${declaration.type.typeName.getText(sourceFile)}`;
    return `${node.text} (schema not inferred)`;
  }
  if (ts.isStringLiteralLike(node)) return `string value ${node.text}`;
  return `${node.getText(sourceFile).replace(/\s+/g, " ").slice(0, 90)} (schema not inferred)`;
}

const events = new Map();
function addEvent(name, kind, file, line, detail) {
  if (lifecycleEvents.has(name) || name.startsWith("<dynamic:")) return;
  const event = events.get(name) || { server: [], web: [], mobile: [] };
  event[kind].push({ file, line, detail });
  events.set(name, event);
}

for (const file of inputFiles) {
  const { text, sourceFile } = sourceFiles.get(file);
  const kind = file.startsWith("backend/") ? "server" : file.startsWith("frontend/") ? "web" : "mobile";
  if (kind !== "server" && !text.includes("socket.io-client")) continue;
  function visit(node) {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      if ((method === "emit" && kind === "server") || (method === "on" && kind !== "server")) {
        const receiver = node.expression.expression;
        const isSocketEmitter = method !== "emit" ||
          (ts.isCallExpression(receiver) && ts.isPropertyAccessExpression(receiver.expression) && receiver.expression.name.text === "to") ||
          (ts.isIdentifier(receiver) && receiver.text === "socket" && file === "backend/src/index.ts");
        if (isSocketEmitter && node.arguments[0]) {
          const names = stringLeaves(node.arguments[0], sourceFile);
          const line = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
          for (const name of names) {
            const detail = method === "emit"
              ? `room ${roomFor(node, sourceFile)}; payload ${objectKeys(node.arguments[1], sourceFile)}`
              : "listener";
            addEvent(name, kind, relative(repoRoot, resolve(repoRoot, file)), line, detail);
          }
        }
      }
    }
    if (ts.isCallExpression(node) && kind === "server" && ts.isIdentifier(node.expression) && node.expression.text === "emitWithRetry" && node.arguments.length >= 4) {
      const names = stringLeaves(node.arguments[2], sourceFile);
      const line = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
      const room = node.arguments[1]?.getText(sourceFile) || "<dynamic>";
      const payload = objectKeys(node.arguments[3], sourceFile);
      for (const name of names) addEvent(name, "server", relative(repoRoot, resolve(repoRoot, file)), line, `ACK-retry room ${room}; payload ${payload}`);
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
}

const eventContract = {
  version: 1,
  events: [...events.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, event]) => ({
    name,
    server: [...new Set(event.server.map(({ file, detail }) => `${file}|${detail}`))].sort(),
    web: [...new Set(event.web.map(({ file }) => file))].sort(),
    mobile: [...new Set(event.mobile.map(({ file }) => file))].sort(),
  })),
};
const contractPath = resolve(backendRoot, "contracts/socket-event-contract-v1.json");
if (process.argv.includes("--check")) {
  let baseline;
  try {
    baseline = JSON.parse(await readFile(contractPath, "utf8"));
  } catch {
    console.error("Socket.IO event baseline is missing; capture it after reviewing the generated inventory.");
    process.exit(1);
  }
  if (JSON.stringify(baseline) !== JSON.stringify(eventContract)) {
    const baselineNames = new Set(baseline.events.map((event) => event.name));
    const currentNames = new Set(eventContract.events.map((event) => event.name));
    console.error("Socket.IO source inventory differs from the reviewed baseline.");
    const added = [...currentNames].filter((name) => !baselineNames.has(name));
    const removed = [...baselineNames].filter((name) => !currentNames.has(name));
    if (added.length) console.error(`New events: ${added.join(", ")}`);
    if (removed.length) console.error(`Removed events: ${removed.join(", ")}`);
    console.error("Review producer, room, payload evidence and client consumers, then regenerate intentionally.");
    process.exit(1);
  }
  console.log(`Socket.IO source inventory matches reviewed baseline (${eventContract.events.length} events).`);
  process.exit(0);
}

const lines = [
  "# Socket.IO Event Inventory",
  "",
  "Generated by `backend/scripts/contracts/generate-socket-event-inventory.mjs` from literal backend Socket.IO emitters and web/mobile listeners. Source paths and line numbers are included for review.",
  "",
  "> **Status: source inventory, not a frozen schema.** Payload fields are inferred from inline object literals or nearby variables. Variable payload schemas and dynamic event names may be incomplete. Client listener presence is evidence of current source compatibility, not proof that all released app versions support the event.",
  "",
  `**Events found:** ${events.size}. ` + "Review producer/consumer mismatches before changing event names.",
  "",
  "| Event | Backend producer(s) and room/payload evidence | Web listener(s) | Mobile listener(s) | Compatibility status |",
  "|---|---|---|---|---|",
];

function references(records) {
  if (!records.length) return "—";
  return records.map(({ file, line, detail }) => `\`${file}:${line}\`${detail ? ` — ${detail}` : ""}`).join("<br>");
}

for (const [name, event] of [...events.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const status = event.server.length
    ? event.web.length && event.mobile.length ? "Both clients listen in source; release compatibility not verified"
      : event.web.length ? "Web listens; mobile listener not found"
        : event.mobile.length ? "Mobile listens; web listener not found"
          : "No literal client listener found"
    : "Client listener found; matching literal backend emitter not found";
  lines.push(`| \`${name}\` | ${references(event.server)} | ${references(event.web)} | ${references(event.mobile)} | ${status} |`);
}

lines.push(
  "",
  "## Compatibility policy",
  "",
  "Do not rename or remove an existing event during repository separation. Add new events compatibly, keep old event aliases until supported client versions are known, and only mark a legacy event removable after release telemetry or an explicit minimum-client policy confirms it is unused.",
  "",
  "The inventory intentionally does not claim payload-level compatibility for events whose payload is passed through an untyped variable. Add explicit shared payload types or JSON Schemas for critical order, payment, delivery-location, and notification events before freezing the contract.",
  "",
);

const output = resolve(backendRoot, "contracts/socket-events.md");
await writeFile(contractPath, `${JSON.stringify(eventContract, null, 2)}\n`);
await writeFile(output, lines.join("\n"));
console.log(`Wrote ${relative(repoRoot, output)} and ${relative(repoRoot, contractPath)} (${events.size} events).`);
