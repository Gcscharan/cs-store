import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const contracts = JSON.parse(await readFile(resolve(here, "../../contracts/responses-v1.json"), "utf8"));
const baseUrl = process.env.CONTRACT_BASE_URL || "http://localhost:5002";

function validate(value, schema, at = "$", errors = []) {
  if (schema.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      errors.push(`${at} must be an object`);
      return errors;
    }
    for (const key of schema.required || []) if (!(key in value)) errors.push(`${at}.${key} is required`);
    for (const [key, childSchema] of Object.entries(schema.properties || {})) {
      if (key in value) validate(value[key], childSchema, `${at}.${key}`, errors);
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(value)) errors.push(`${at} must be an array`);
    else if (schema.items) value.forEach((item, index) => validate(item, schema.items, `${at}[${index}]`, errors));
  } else if (schema.type === "string") {
    if (typeof value !== "string") errors.push(`${at} must be a string`);
    else {
      if (schema.enum && !schema.enum.includes(value)) errors.push(`${at} must be one of ${schema.enum.join(", ")}`);
      if (schema.format === "date-time" && (!Number.isFinite(Date.parse(value)) || !/^\d{4}-\d\d-\d\dT/.test(value))) {
        errors.push(`${at} must be an ISO date-time string`);
      }
    }
  } else if (schema.type === "number" && (typeof value !== "number" || !Number.isFinite(value))) {
    errors.push(`${at} must be a finite number`);
  }
  return errors;
}

let failures = 0;
for (const contract of contracts.cases) {
  const url = new URL(contract.path, baseUrl);
  try {
    const response = await fetch(url, { method: contract.method });
    if (response.status !== contract.expectedStatus) {
      console.error(`${contract.name}: expected HTTP ${contract.expectedStatus}, got ${response.status}`);
      failures++;
      continue;
    }
    let body;
    try {
      body = await response.json();
    } catch {
      console.error(`${contract.name}: response was not valid JSON`);
      failures++;
      continue;
    }
    const errors = validate(body, contract.schema);
    if (errors.length) {
      console.error(`${contract.name}: response contract mismatch\n  ${errors.join("\n  ")}`);
      failures++;
    } else {
      console.log(`${contract.name}: HTTP ${response.status}, response shape matches`);
    }
  } catch (error) {
    console.error(`${contract.name}: request failed (${error instanceof Error ? error.message : String(error)})`);
    failures++;
  }
}

if (failures) process.exitCode = 1;
else console.log(`All ${contracts.cases.length} read-only response contracts passed against ${baseUrl}.`);
