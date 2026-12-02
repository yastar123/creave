import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Pool, type PoolClient } from "pg";

type JsonRecord = Record<string, unknown>;
type CollectionRow = { collection_key: string; items: unknown };
type CmsPageRow = { page_id: string; sections: unknown };
type SyncChange = { path: string; before: unknown; after: unknown };

const collectionKeys = ["services", "projects", "articles"] as const;
const legacyServiceName = "Brand Identity & Visual";
const serviceName = "Visual Brand Identity";

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function setExactValue(
  record: JsonRecord,
  key: string,
  expected: string,
  replacement: string,
  path: string,
  changes: SyncChange[],
) {
  if (record[key] !== expected) return;
  record[key] = replacement;
  changes.push({ path, before: expected, after: replacement });
}

export function planBrandIdentityNameSync(
  collectionRows: readonly CollectionRow[],
  pageRows: readonly CmsPageRow[],
) {
  const changes: SyncChange[] = [];
  const warnings: string[] = [];
  const nextCollections = new Map<string, unknown>();

  for (const key of collectionKeys) {
    const row = collectionRows.find((candidate) => candidate.collection_key === key);
    if (!row) {
      warnings.push(`The ${key} collection is missing; it was skipped.`);
      continue;
    }
    if (!Array.isArray(row.items)) {
      warnings.push(`The ${key} collection is not an array; it was skipped.`);
      continue;
    }

    const nextItems = structuredClone(row.items) as unknown[];
    if (key === "services") {
      const service = nextItems.find(
        (item) => isRecord(item) && item["to"] === "/brand-identity-namibia",
      );
      if (!isRecord(service)) {
        warnings.push("No Brand Identity service record was found; it was skipped.");
      } else {
        setExactValue(
          service,
          "title",
          legacyServiceName,
          serviceName,
          `services[/brand-identity-namibia].title`,
          changes,
        );
        setExactValue(
          service,
          "short",
          "Brand Identity\n& Visual",
          serviceName,
          `services[/brand-identity-namibia].short`,
          changes,
        );
      }
    } else if (key === "projects") {
      for (const project of nextItems) {
        if (!isRecord(project)) continue;
        if (Array.isArray(project["services"])) {
          project["services"] = project["services"].map((item, index) => {
            if (item !== legacyServiceName) return item;
            changes.push({
              path: `projects[${String(project["slug"])}].services[${index}]`,
              before: item,
              after: serviceName,
            });
            return serviceName;
          });
        }
        setExactValue(
          project,
          "category",
          "Brand identity & visual",
          serviceName,
          `projects[${String(project["slug"])}].category`,
          changes,
        );
      }
    } else {
      for (const article of nextItems) {
        if (!isRecord(article) || !isRecord(article["related"])) continue;
        if (article["related"]["to"] !== "/brand-identity-namibia") continue;
        setExactValue(
          article["related"],
          "label",
          legacyServiceName,
          serviceName,
          `articles[${String(article["slug"])}].related.label`,
          changes,
        );
      }
    }
    nextCollections.set(key, nextItems);
  }

  const brandPage = pageRows.find((row) => row.page_id === "brand-identity");
  let nextSections: unknown = brandPage?.sections;
  if (!brandPage) {
    warnings.push("The brand-identity CMS page is missing; its hero copy was skipped.");
  } else if (Array.isArray(brandPage.sections)) {
    nextSections = structuredClone(brandPage.sections);
    for (const section of nextSections) {
      if (!isRecord(section) || section["id"] !== "hero" || !isRecord(section["fields"])) continue;
      const fields = section["fields"];
      setExactValue(fields, "eyebrow", "BRAND IDENTITY & VISUAL SYSTEMS IN NAMIBIA", "VISUAL BRAND IDENTITY IN NAMIBIA", "brand-identity.hero.eyebrow", changes);
      setExactValue(fields, "headingStart", "Brand identity &", "Visual brand", "brand-identity.hero.headingStart", changes);
      setExactValue(fields, "headingAccent", "visual systems", "identity", "brand-identity.hero.headingAccent", changes);
    }
  } else {
    warnings.push("The brand-identity CMS sections are not an array; hero copy was skipped.");
  }

  return {
    changes,
    warnings,
    collections: nextCollections,
    pageSections: nextSections,
  };
}

async function fetchSnapshot(client: PoolClient, lock = false) {
  const lockClause = lock ? " FOR UPDATE" : "";
  const collectionResult = await client.query<CollectionRow>(
    `SELECT collection_key, items
     FROM public.cms_content_collections
     WHERE collection_key = ANY($1::text[])${lockClause}`,
    [[...collectionKeys]],
  );
  const pageResult = await client.query<CmsPageRow>(
    `SELECT page_id, sections
     FROM public.cms_pages
     WHERE page_id = 'brand-identity'${lockClause}`,
  );
  return { collectionRows: collectionResult.rows, pageRows: pageResult.rows };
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
    console.log("Dry run: npx tsx scripts/sync-brand-identity-name.ts");
    console.log("Apply: npx tsx scripts/sync-brand-identity-name.ts --apply --backup <new-json-file>");
    console.log("Apply only replaces exact legacy default values and preserves customized CMS copy.");
    return;
  }

  let apply = false;
  let backupPath: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--apply" && !apply) {
      apply = true;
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

  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  try {
    if (!apply) {
      const snapshot = await fetchSnapshot(client);
      const plan = planBrandIdentityNameSync(snapshot.collectionRows, snapshot.pageRows);
      console.log(JSON.stringify({ changes: plan.changes, warnings: plan.warnings }, null, 2));
      return;
    }

    await client.query("BEGIN");
    try {
      const snapshot = await fetchSnapshot(client, true);
      const plan = planBrandIdentityNameSync(snapshot.collectionRows, snapshot.pageRows);
      if (plan.changes.length === 0) {
        await client.query("COMMIT");
        console.log(JSON.stringify({ changes: [], warnings: plan.warnings }, null, 2));
        return;
      }

      const resolvedBackupPath = resolve(backupPath!);
      await mkdir(dirname(resolvedBackupPath), { recursive: true });
      await writeFile(
        resolvedBackupPath,
        JSON.stringify({ createdAt: new Date().toISOString(), ...snapshot }, null, 2),
        { encoding: "utf8", flag: "wx" },
      );

      for (const [key, items] of plan.collections) {
        const previous = snapshot.collectionRows.find((row) => row.collection_key === key)?.items;
        if (JSON.stringify(previous) === JSON.stringify(items)) continue;
        await client.query(
          `UPDATE public.cms_content_collections
           SET items = $2::jsonb, updated_at = NOW()
           WHERE collection_key = $1`,
          [key, JSON.stringify(items)],
        );
      }
      if (JSON.stringify(snapshot.pageRows[0]?.sections) !== JSON.stringify(plan.pageSections)) {
        await client.query(
          `UPDATE public.cms_pages
           SET sections = $2::jsonb, updated_at = NOW()
           WHERE page_id = $1`,
          ["brand-identity", JSON.stringify(plan.pageSections)],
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
    console.error(error instanceof Error ? error.message : "Brand service name synchronization failed.");
    process.exitCode = 1;
  });
}
