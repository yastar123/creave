export function getConfiguredAdminPath(env: NodeJS.ProcessEnv = process.env) {
  const configured = env["ADMIN_PATH"]?.trim();
  if (!configured) return "/lumberjack";

  const reservedPaths = new Set([
    "/",
    "/about",
    "/admin",
    "/brand-identity-namibia",
    "/contact",
    "/creative-visuals-motion-namibia",
    "/journal",
    "/login",
    "/maintenance",
    "/pages",
    "/privacy-policy",
    "/services",
    "/sign-in",
    "/social-media-management-namibia",
    "/social-media-portfolio",
    "/terms",
    "/web-solutions-namibia",
    "/work",
  ]);

  if (
    configured.length < 3
    || configured.length > 41
    || !/^\/[a-z0-9-]+$/.test(configured)
    || reservedPaths.has(configured)
    || configured.startsWith("/api")
  ) {
    console.warn("ADMIN_PATH is invalid. Using fallback /lumberjack.");
    return "/lumberjack";
  }

  return configured;
}
