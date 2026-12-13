import { afterEach, describe, expect, it, vi } from "vitest";
import { __resetServerEnvForTests, serverEnv } from "@/lib/server-env";

describe("server settings pasted into a host dashboard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    __resetServerEnvForTests();
  });

  it("reads a switch with a stray newline or capital letters as on", () => {
    for (const value of ["true", "\ntrue", " TRUE \n", "1"]) {
      vi.stubEnv("ENABLE_AI_CHATBOT", value);
      __resetServerEnvForTests();
      expect(serverEnv().ENABLE_AI_CHATBOT).toBe(true);
    }
  });

  it("keeps a switch off unless it says true or 1", () => {
    for (const value of ["", "false", "yes", "0"]) {
      vi.stubEnv("ENABLE_AI_CHATBOT", value);
      __resetServerEnvForTests();
      expect(serverEnv().ENABLE_AI_CHATBOT).toBe(false);
    }
  });
});
