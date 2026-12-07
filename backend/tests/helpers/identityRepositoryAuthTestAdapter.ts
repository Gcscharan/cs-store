import type { IdentityUser } from "../../src/postgres/identityRepository";
import { getMongoIdentityFixture } from "./mongoIdentityFixtureStore";

/**
 * Test-only replacement for the identity repository imported by
 * src/middleware/auth.ts. It resolves only fixture IDs created by the explicit
 * Mongo user factories. Unknown IDs are absent in this PostgreSQL-free test
 * harness and resolve as not found.
 */
export class IdentityRepository {
  async findById(id: string, withPassword = false): Promise<IdentityUser | null> {
    const fixture = getMongoIdentityFixture(id);
    if (fixture) {
      if (!withPassword) delete fixture.passwordHash;
      return fixture;
    }
    // The full-safe Jest harness intentionally has no PostgreSQL runtime. An
    // unregistered identity is absent from this fixture environment.
    return null;
  }
}

export type { IdentityUser };
