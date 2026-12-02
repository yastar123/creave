import { describe, it } from "vitest";

import { assertHydrationAndNavigation } from "./hydration-test-helpers";

describe("homepage SSR hydration", () => {
  it("hydrates / without warnings and navigates to a service page", async () => {
    await assertHydrationAndNavigation("/", "/brand-identity-namibia");
  });
});
