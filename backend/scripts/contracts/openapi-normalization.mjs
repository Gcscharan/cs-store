const methods = new Set(["get", "post", "put", "patch", "delete", "options", "head", "trace"]);

export function normalizeOpenApiPaths(paths) {
  const normalized = {};
  for (const [rawPath, rawOperations] of Object.entries(paths || {})) {
    let path = rawPath;
    if (path.startsWith("/api/ RegExp(") && path.includes("/products") && path.includes("/reviews")) {
      const close = path.lastIndexOf(") ");
      const suffix = close >= 0 ? path.slice(close + 2) : "";
      path = `/api/products/{productId}/reviews${suffix}`;
    }
    path = path.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, "{$1}");

    const operations = normalized[path] || {};
    for (const [method, rawOperation] of Object.entries(rawOperations || {})) {
      if (!methods.has(method.toLowerCase())) {
        operations[method] = rawOperation;
        continue;
      }
      const operation = structuredClone(rawOperation);
      const existing = Array.isArray(operation.parameters) ? operation.parameters : [];
      const existingPathNames = new Set(existing.filter((item) => item.in === "path").map((item) => item.name));
      const parameters = [...existing];
      for (const name of path.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g)) {
        if (!existingPathNames.has(name[1])) {
          parameters.push({
            name: name[1],
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "Inferred from the Express route parameter; confirm the identifier format.",
          });
        }
      }
      if (parameters.length) operation.parameters = parameters;
      operations[method] = operation;
    }
    normalized[path] = operations;
  }
  return Object.fromEntries(Object.entries(normalized).sort(([a], [b]) => a.localeCompare(b)));
}
