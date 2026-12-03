import path from "path";
import { runPostgresMigrations } from "../migrate";

describe("PostgreSQL migration runner", () => {
  it("lists versioned SQL files in dry-run mode without connecting", async () => {
    const output: string[] = [];
    const migrations = await runPostgresMigrations({
      dryRun: true,
      migrationsDir: path.join(__dirname, "..", "migrations"),
      log: (message) => output.push(message),
    });
    expect(migrations).toContain("001_create_media_objects.sql");
    expect(output).toContain("migration file 001_create_media_objects.sql (applied status not checked)");
  });
});
