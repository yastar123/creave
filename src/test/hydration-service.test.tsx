import { describe, it } from "vitest";

import { assertHydrationAndNavigation } from "./hydration-test-helpers";

describe("service page SSR hydration", () => {
  it("hydrates a service page without warnings and navigates home", async () => {
    await assertHydrationAndNavigation("/brand-identity-namibia", "/");
  });
});
