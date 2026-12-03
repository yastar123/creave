import "dotenv/config";

import { pathToFileURL } from "node:url";
import { Pool } from "pg";

type StoredPage = {
  page_id: string;
  sections: Array<{
    id?: string;
    fields?: Record<string, unknown>;
  }>;
};

export function findEmptyCmsPageFields(pages: StoredPage[]) {
  return pages.flatMap(({ page_id, sections }) =>
    (Array.isArray(sections) ? sections : []).flatMap((section) =>
      Object.entries(section.fields ?? {})
        .filter(([, value]) => value === "")
        .map(([field]) => ({
          pageId: page_id,
          sectionId: section.id ?? "(unknown section)",
          field,
        })),
    ),
  );
}

async function main() {
  if (!process.env["DATABASE_URL"]) {
    console.error("Set DATABASE_URL to a read-only CMS database connection.");
    process.exitCode = 1;
    return;
  }

  const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN READ ONLY");
      const { rows } = await client.query<StoredPage>(
        "SELECT page_id, sections FROM public.cms_pages ORDER BY page_id",
      );
      await client.query("COMMIT");

      const emptyFields = findEmptyCmsPageFields(rows);
      if (emptyFields.length === 0) {
        console.log("No explicitly empty CMS page fields found.");
      } else {
        console.log("page_id\tsection\tfield");
        for (const field of emptyFields) {
          console.log(`${field.pageId}\t${field.sectionId}\t${field.field}`);
        }
      }
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main().catch(() => {
    console.error("Could not read empty fields from cms_pages.");
    process.exitCode = 1;
  });
}
