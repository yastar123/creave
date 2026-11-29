import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Pool, type PoolClient } from "pg";

import { cmsPageDefaultSections } from "../src/lib/cms-page-defaults";
import {
  defaultSocialMediaPackages,
  defaultWebsitePackages,
} from "../src/lib/service-packages";

type JsonRecord = Record<string, unknown>;
type CmsPageRow = { page_id: string; sections: unknown };
type SyncChange = { path: string; before: unknown; after: unknown };
type PageUpdate = { pageId: string; sections: unknown };

const servicePackages = [
  {
    to: "/social-media-management-namibia",
    packages: defaultSocialMediaPackages,
  },
  { to: "/web-solutions-namibia", packages: defaultWebsitePackages },
];
const legacyPackageNamesReplacedByDefaults: Record<string, readonly string[]> = {
  "/social-media-management-namibia": ["Social Media 360°"],
};
const pageSections: Record<string, readonly string[]> = {
  "social-media-management": ["hero", "intro", "packages", "faq"],
  "web-solutions": ["hero", "intro", "packages", "faq"],
  about: ["hero", "intro", "direction"],
};

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isEqual(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function planLegacyServiceCopySync(
  collectionItems: unknown,
  pageRows: readonly CmsPageRow[],
  options: { includePageCopy?: boolean; servicePaths?: readonly string[] } = {},
) {
  const changes: SyncChange[] = [];
  const warnings: string[] = [];
  const nextItems = Array.isArray(collectionItems) ? [...collectionItems] : [];

  if (!Array.isArray(collectionItems)) {
    warnings.push("The services collection is missing or is not an array; package defaults were skipped.");
  } else {
    for (const target of servicePackages.filter(
      (item) => !options.servicePaths || options.servicePaths.includes(item.to),
    )) {
      const serviceIndex = nextItems.findIndex(
        (item) => isRecord(item) && item["to"] === target.to,
      );
      if (serviceIndex < 0) {
        warnings.push(`No services record found for ${target.to}; packages were skipped.`);
        continue;
      }

      const service = nextItems[serviceIndex];
      if (!isRecord(service)) continue;
      if (
        Object.prototype.hasOwnProperty.call(service, "packages")
        && !Array.isArray(service["packages"])
      ) {
        warnings.push(`Packages on ${target.to} are not an array; they were not changed.`);
        continue;
      }
      const previousPackages: unknown[] = Array.isArray(service["packages"])
        ? service["packages"]
        : [];
      const desiredNames = new Set(target.packages.map((pkg) => pkg.name));
      const nextPackages = target.packages.map((desired) => {
        const previous = previousPackages.find(
          (pkg) => isRecord(pkg) && pkg["name"] === desired.name,
        );
        const merged = { ...previous, ...desired };
        if (!isEqual(previous, merged)) {
          changes.push({
            path: `services[${target.to}].packages[${desired.name}]`,
            before: previous ?? null,
            after: merged,
          });
        }
        return merged;
      });
      const replacedLegacyNames = new Set(
        legacyPackageNamesReplacedByDefaults[target.to] ?? [],
      );
      nextPackages.push(
        ...previousPackages.filter(
          (pkg) => {
            if (
              isRecord(pkg)
              && typeof pkg["name"] === "string"
              && replacedLegacyNames.has(pkg["name"])
              && !desiredNames.has(pkg["name"])
            ) {
              changes.push({
                path: `services[${target.to}].packages[${pkg["name"]}]`,
                before: pkg,
                after: null,
              });
              return false;
            }
            return !isRecord(pkg)
              || typeof pkg["name"] !== "string"
              || !desiredNames.has(pkg["name"]);
          },
        ),
      );

      if (!isEqual(service["packages"], nextPackages)) {
        nextItems[serviceIndex] = { ...service, packages: nextPackages };
      }
    }
  }

  const pageUpdates: PageUpdate[] = [];
  for (const pageId of options.includePageCopy === false ? [] : Object.keys(pageSections)) {
    const storedPage = pageRows.find((page) => page.page_id === pageId);
    if (!storedPage) {
      warnings.push(`No stored CMS page found for ${pageId}; page copy was skipped.`);
      continue;
    }

    const pageDefaults = cmsPageDefaultSections[pageId];
    const nextSections = Array.isArray(storedPage.sections)
      ? [...storedPage.sections]
      : [];
    if (!Array.isArray(storedPage.sections)) {
      warnings.push(`Stored sections for ${pageId} are not an array; page copy was skipped.`);
      continue;
    }
    let pageChanged = false;

    for (const defaultSection of pageDefaults.filter((item) =>
      pageSections[pageId]?.includes(item.id),
    )) {
      const sectionIndex = nextSections.findIndex(
        (item) => isRecord(item) && item["id"] === defaultSection.id,
      );
      if (sectionIndex < 0) {
        warnings.push(`Section ${defaultSection.id} is missing from ${pageId}; it was not added.`);
        continue;
      }

      const section = nextSections[sectionIndex];
      if (!isRecord(section)) continue;
      if (
        Object.prototype.hasOwnProperty.call(section, "fields")
        && !isRecord(section["fields"])
      ) {
        warnings.push(`Fields for ${defaultSection.id} on ${pageId} are not an object; they were not changed.`);
        continue;
      }
      const previousFields = isRecord(section["fields"]) ? section["fields"] : {};
      const nextFields = { ...previousFields, ...defaultSection.fields };

      for (const [field, nextValue] of Object.entries(defaultSection.fields)) {
        const previousValue = previousFields[field];
        if (!isEqual(previousValue, nextValue)) {
          changes.push({
            path: `cms_pages[${pageId}].sections[${defaultSection.id}].fields.${field}`,
            before: previousValue ?? null,
            after: nextValue,
          });
        }
      }

      if (!isEqual(previousFields, nextFields)) {
        nextSections[sectionIndex] = { ...section, fields: nextFields };
        pageChanged = true;
      }
    }

    if (pageChanged) pageUpdates.push({ pageId, sections: nextSections });
  }

  return {
    collectionItems: nextItems,
    pageUpdates,
    changes,
    warnings,
  };
}

async function fetchSnapshot(client: Pool | PoolClient, lockRows = false) {
  const lock = lockRows ? " FOR UPDATE" : "";
  const collectionResult = await client.query<{ items: unknown }>(
    `SELECT items FROM public.cms_content_collections WHERE collection_key = 'services'${lock}`,
  );
  const pageResult = await client.query<CmsPageRow>(
    `SELECT page_id, sections
     FROM public.cms_pages
     WHERE page_id = ANY($1::varchar[])${lock}`,
    [Object.keys(pageSections)],
  );
  return {
    collectionRow: collectionResult.rows[0] ?? null,
    collectionItems: collectionResult.rows[0]?.items,
    pageRows: pageResult.rows,
  };
}

function assertWriteTarget() {
  const target = process.env["DB_PUSH_TARGET"];
  if (target !== "development" && target !== "production") {
    throw new Error("For --apply, set DB_PUSH_TARGET=development or DB_PUSH_TARGET=production.");
  }
  if (target === "production") {
    if (process.env["NODE_ENV"] !== "production") {
      throw new Error("Production apply requires NODE_ENV=production.");
    }
    if (process.env["DB_PUSH_CONFIRM_PRODUCTION"] !== "YES") {
      throw new Error("Production apply requires DB_PUSH_CONFIRM_PRODUCTION=YES.");
    }
  } else if (process.env["NODE_ENV"] === "production") {
    throw new Error("Production mode cannot apply to a development target.");
  }
}

async function run() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    console.log("Dry run: npx tsx scripts/sync-legacy-service-copy.ts");
    console.log("Apply: npx tsx scripts/sync-legacy-service-copy.ts --apply --backup <new-json-file>");
    console.log("Social Media only: add --social-media-only to limit synchronization to that service's packages.");
    console.log("The legacy Social Media 360° package is replaced by the three approved Social Media packages.");
    return;
  }
  let apply = false;
  let socialMediaOnly = false;
  let backupPath: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--apply" && !apply) {
      apply = true;
    } else if (arg === "--social-media-only" && !socialMediaOnly) {
      socialMediaOnly = true;
    } else if (arg === "--backup" && !backupPath && args[index + 1]) {
      backupPath = args[index + 1];
      index += 1;
    } else {
      throw new Error(`Unknown or repeated command-line argument: ${arg}`);
    }
  }
  if (apply && !backupPath) throw new Error("--apply requires --backup <new-json-file>.");
  if (!apply && backupPath) throw new Error("--backup is only used together with --apply.");
  if (apply) assertWriteTarget();

  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) throw new Error("DATABASE_URL is missing.");

  const syncOptions = socialMediaOnly
    ? {
      includePageCopy: false,
      servicePaths: ["/social-media-management-namibia"],
    }
    : {};
  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    if (!apply) {
      const snapshot = await fetchSnapshot(client);
      const plan = planLegacyServiceCopySync(snapshot.collectionItems, snapshot.pageRows, syncOptions);
      console.log(JSON.stringify({ changes: plan.changes, warnings: plan.warnings }, null, 2));
      return;
    }

    await client.query("BEGIN");
    try {
      const snapshot = await fetchSnapshot(client, true);
      const plan = planLegacyServiceCopySync(snapshot.collectionItems, snapshot.pageRows, syncOptions);
      if (plan.changes.length === 0) {
        await client.query("COMMIT");
        console.log(JSON.stringify({ changes: [], warnings: plan.warnings }, null, 2));
        return;
      }

      const resolvedBackupPath = resolve(backupPath!);
      await mkdir(dirname(resolvedBackupPath), { recursive: true });
      await writeFile(
        resolvedBackupPath,
        JSON.stringify(
          {
            createdAt: new Date().toISOString(),
            collectionRow: snapshot.collectionRow,
            pageRows: snapshot.pageRows,
          },
          null,
          2,
        ),
        { encoding: "utf8", flag: "wx" },
      );

      if (snapshot.collectionRow && !isEqual(snapshot.collectionItems, plan.collectionItems)) {
        await client.query(
          `UPDATE public.cms_content_collections
           SET items = $1::jsonb, updated_at = NOW()
           WHERE collection_key = 'services'`,
          [JSON.stringify(plan.collectionItems)],
        );
      }
      for (const page of plan.pageUpdates) {
        await client.query(
          `UPDATE public.cms_pages
           SET sections = $2::jsonb, updated_at = NOW()
           WHERE page_id = $1`,
          [page.pageId, JSON.stringify(page.sections)],
        );
      }
      await client.query("COMMIT");
      console.log(JSON.stringify({
        applied: plan.changes.length,
        backup: resolvedBackupPath,
        warnings: plan.warnings,
      }, null, 2));
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Service copy synchronization failed.");
    process.exitCode = 1;
  });
}
