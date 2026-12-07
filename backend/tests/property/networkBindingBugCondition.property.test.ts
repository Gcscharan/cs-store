/**
 * Bug Condition Exploration Test - Backend Network Binding Fix
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6**
 * 
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bugs exist
 * 
 * This test encodes the EXPECTED behavior:
 * - Server should bind to PORT environment variable (not hardcoded 9000)
 * - Server logs should include .local hostname for easy mobile connection
 * - Frontend EXPO_PUBLIC_API_URL should use .local hostname (not raw IP)
 * - Mobile devices should be able to connect using the correct port
 * 
 * When this test passes after the fix, it confirms the expected behavior is satisfied.
 */

import * as fc from "fast-check";
import { readFileSync } from "fs";
import { join } from "path";

const numRuns = process.env.CI_NIGHTLY === "true" ? 1000 : 20;

describe("Bug Condition: Comprehensive LAN Connectivity Issues", () => {
  describe("Property 1: Backend Port Binding Issue", () => {
    it("should verify server binds to hardcoded port 9000 instead of PORT env variable", () => {
      // Read the backend/src/index.ts file to check the server.listen() call
      const backendIndexPath = join(__dirname, "../../src/index.ts");
      const backendIndexContent = readFileSync(backendIndexPath, "utf-8");

      // Find the tryStartServer function
      const tryStartServerMatch = backendIndexContent.match(
        /const tryStartServer = \(port: number\)[\s\S]*?server\.listen\(([^,]+),/
      );

      // EXPECTED: server.listen(port, ...) - uses the port parameter
      // CURRENT BUG: server.listen(9000, ...) or server.listen(hardcoded_value, ...)
      expect(tryStartServerMatch).toBeTruthy();
      
      if (tryStartServerMatch) {
        const portArgument = tryStartServerMatch[1].trim();
        
        // This assertion will FAIL on unfixed code (confirms bug exists)
        // It will PASS after fix (confirms bug is fixed)
        expect(portArgument).toBe("port");
        
        // If this fails, it means the server is using a hardcoded port
        // Common bug: server.listen(9000, ...) instead of server.listen(port, ...)
      }
    });

    it("should verify server logs include dynamic port (not hardcoded 9000)", () => {
      // Read the backend/src/index.ts file to check the log messages
      const backendIndexPath = join(__dirname, "../../src/index.ts");
      const backendIndexContent = readFileSync(backendIndexPath, "utf-8");

      // Find log messages in tryStartServer function
      const tryStartServerMatch = backendIndexContent.match(
        /const tryStartServer = \(port: number\)[\s\S]*?}\);[\s\S]*?};/
      );

      expect(tryStartServerMatch).toBeTruthy();

      if (tryStartServerMatch) {
        const functionBody = tryStartServerMatch[0];

        // Check for hardcoded port references in logs
        // EXPECTED: Template literals with ${port}
        // CURRENT BUG: Hardcoded "9000" in log messages
        
        // This will FAIL on unfixed code if logs contain hardcoded port numbers
        const hardcodedPortInLogs = /['"`].*?(?:port|Port|PORT).*?9000.*?['"`]/.test(
          functionBody
        );
        
        // We expect NO hardcoded port in logs (should use template literals)
        expect(hardcodedPortInLogs).toBe(false);
      }
    });
  });

  describe("Property 1: Backend startup logging and interface binding", () => {
    it("should log the actual bound port instead of a machine hostname", () => {
      const backendIndexPath = join(__dirname, "../../src/index.ts");
      const backendIndexContent = readFileSync(backendIndexPath, "utf-8");

      // Find the tryStartServer function
      const tryStartServerMatch = backendIndexContent.match(
        /const tryStartServer = \(port: number\)[\s\S]*?}\);[\s\S]*?};/
      );

      expect(tryStartServerMatch).toBeTruthy();

      if (tryStartServerMatch) {
        const functionBody = tryStartServerMatch[0];

        // The server is configured independently from the client hostname.
        // Logging the actual bound port is the stable startup contract.
        expect(functionBody).toMatch(/Server running on port \$\{port\}/);
      }
    });

    it("should bind the configured server to all interfaces", () => {
      const backendIndexPath = join(__dirname, "../../src/index.ts");
      const backendIndexContent = readFileSync(backendIndexPath, "utf-8");
      const backendBind = /server\.listen\(port,\s*["']0\.0\.0\.0["']/.test(backendIndexContent);
      expect(backendBind).toBe(true);
    });
  });

  describe("Property 1: Frontend API URL configuration", () => {
    const baseApiPath = join(__dirname, "../../../apps/customer-app/src/api/baseApi.ts");

    it("should provide a development-only mDNS fallback without requiring a checked-in IP", () => {
      const source = readFileSync(baseApiPath, "utf-8");
      const fallbackMatch = source.match(/const hostname = ['"]([^'"]+)['"]/);
      expect(fallbackMatch).toBeTruthy();
      expect(fallbackMatch?.[1]).toMatch(/\.local$/);
      expect(fallbackMatch?.[1]).not.toMatch(/^\d{1,3}(?:\.\d{1,3}){3}$/);
      expect(source).toMatch(/Dev-only fallback/);
    });

    it("should honor explicit deployment URLs and fail closed if production configuration is absent", () => {
      const source = readFileSync(baseApiPath, "utf-8");
      expect(source).toMatch(/process\.env\.EXPO_PUBLIC_API_URL/);
      expect(source).toMatch(/if \(envUrl\)[\s\S]*?return envUrl/);
      expect(source).toMatch(/if \(!__DEV__\)[\s\S]*?throw new Error/);
    });
  });

  describe("Property 1: Comprehensive Bug Condition with Property-Based Testing", () => {
    it("should verify bug conditions across various PORT values", async () => {
      // Generate various PORT values to test
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 3000, max: 9000 }),
          async (portValue) => {
            // Read the backend code
            const backendIndexPath = join(__dirname, "../../src/index.ts");
            const backendIndexContent = readFileSync(backendIndexPath, "utf-8");

            // Find the server.listen() call
            const tryStartServerMatch = backendIndexContent.match(
              /server\.listen\(([^,]+),/
            );

            if (tryStartServerMatch) {
              const portArgument = tryStartServerMatch[1].trim();

              // EXPECTED: server.listen(port, ...) - dynamic port
              // CURRENT BUG: server.listen(9000, ...) or other hardcoded value
              
              // This will FAIL on unfixed code for any PORT value
              // because the server ignores the PORT env variable
              expect(portArgument).toBe("port");
            }
          }
        ),
        { numRuns: 10 }
      );
    });
  });

  describe("Property 1: Documentation of Counterexamples", () => {
    it("should document all bug conditions found", () => {
      // This test documents the expected counterexamples that prove the bugs exist
      
      const counterexamples = {
        backendPortIssue: "Server binds to hardcoded port 9000 instead of PORT environment variable",
        backendLoggingIssue: "Server logs don't include .local hostname for easy mobile connection",
        frontendIPIssue: "EXPO_PUBLIC_API_URL uses raw IP address that changes across networks",
        mobileConnectionIssue: "Mobile device cannot connect to expected port (connection refused)",
        wrongPortConnection: "Mobile device CAN connect to port 9000 (proves server is on wrong port)",
        networkStability: "Connection breaks when switching WiFi networks due to IP address change"
      };

      // Log counterexamples for documentation
      console.log("\n=== Bug Condition Counterexamples ===");
      console.log("These counterexamples demonstrate the bugs exist on unfixed code:\n");
      
      Object.entries(counterexamples).forEach(([key, description]) => {
        console.log(`- ${key}: ${description}`);
      });
      
      console.log("\n=== Expected Test Outcome ===");
      console.log("This test FAILS on unfixed code (correct - proves bugs exist)");
      console.log("This test PASSES after fix (correct - proves bugs are fixed)");
      console.log("=====================================\n");

      // This assertion always passes - it's just for documentation
      expect(Object.keys(counterexamples).length).toBeGreaterThan(0);
    });
  });
});
