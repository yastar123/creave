import { randomUUID } from "node:crypto";
import { mkdir, readdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import type { Express, NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { fileTypeFromFile } from "file-type";
import multer from "multer";
import type { Pool } from "pg";

import { defaultCmsGlobals } from "../src/lib/cms-shared";
import { cmsPageDefaultSections } from "../src/lib/cms-page-defaults";
import { getAdminSessionForStore } from "./auth";

const maxFileSize = 100 * 1024 * 1024;
const allowedTypes: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
const mediaFileId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(avif|gif|jpg|png|webp|mp4|webm)$/;

function collectMediaReferences(value: unknown, needle: string, location: string, results: string[]) {
  if (typeof value === "string") {
    if (value.includes(needle)) results.push(location);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectMediaReferences(item, needle, `${location}[${index}]`, results));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) {
      collectMediaReferences(nested, needle, `${location}.${key}`, results);
    }
  }
}

async function findMediaReferences(pool: Pool, url: string) {
  const [collections, pages, globals] = await Promise.all([
    pool.query<{ collection_key: string; items: unknown }>(
      "SELECT collection_key, items FROM public.cms_content_collections",
    ),
    pool.query<{ page_id: string; sections: unknown }>(
      "SELECT page_id, sections FROM public.cms_pages",
    ),
    pool.query<{ content_key: string; content: unknown }>(
      "SELECT content_key, content FROM public.cms_globals",
    ),
  ]);
  const usages: string[] = [];
  for (const row of collections.rows) {
    collectMediaReferences(row.items, url, `CMS collection ${row.collection_key}`, usages);
  }
  for (const row of pages.rows) {
    collectMediaReferences(row.sections, url, `CMS page ${row.page_id}`, usages);
  }
  for (const row of globals.rows) {
    collectMediaReferences(row.content, url, `Site settings ${row.content_key}`, usages);
  }
  collectMediaReferences(cmsPageDefaultSections, url, "Built-in page defaults", usages);
  collectMediaReferences(defaultCmsGlobals, url, "Built-in site settings", usages);
  return [...new Set(usages)];
}

export function registerCmsMediaRoutes(app: Express, mediaDirectory: string, pool: Pool) {
  const deleteLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Media deletion is temporarily unavailable. Try again later." },
  });
  const upload = multer({
    storage: multer.diskStorage({
      destination: (_request, _file, callback) => {
        void mkdir(mediaDirectory, { recursive: true }).then(
          () => callback(null, mediaDirectory),
          (error: unknown) => callback(
            error instanceof Error ? error : new Error("Could not create the media upload directory."),
            mediaDirectory,
          ),
        );
      },
      filename: (_request, _file, callback) => callback(null, `${randomUUID()}.upload`),
    }),
    limits: { fileSize: maxFileSize, files: 1 },
    fileFilter: (_request, file, callback) => {
      if (Object.prototype.hasOwnProperty.call(allowedTypes, file.mimetype)) {
        callback(null, true);
        return;
      }
      callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "file"));
    },
  });

  app.use("/api/cms/admin/media", async (request: Request, response: Response, next: NextFunction) => {
    if (!(await getAdminSessionForStore(request, pool))) {
      response.status(401).json({ error: "Sign in to manage site media." });
      return;
    }
    next();
  });

  app.get("/api/cms/admin/media", async (_request, response) => {
    await mkdir(mediaDirectory, { recursive: true });
    const entries = await readdir(mediaDirectory, { withFileTypes: true });
    const assets = await Promise.all(
      entries
        .filter((entry) => entry.isFile() && /^[0-9a-f-]{36}\.(avif|gif|jpg|png|webp|mp4|webm)$/.test(entry.name))
        .map(async (entry) => {
          const filePath = path.join(mediaDirectory, entry.name);
          const [metadata, fileType] = await Promise.all([stat(filePath), fileTypeFromFile(filePath)]);
          if (!fileType) return null;
          return {
            url: `/uploads/${entry.name}`,
            name: entry.name,
            mimeType: fileType.mime,
            size: metadata.size,
            uploadedAt: metadata.mtime.toISOString(),
          };
        }),
    );

    response.setHeader("Cache-Control", "no-store");
    response.json({
      assets: assets.filter((asset): asset is NonNullable<typeof asset> => asset !== null)
        .sort((left, right) => right.uploadedAt.localeCompare(left.uploadedAt)),
    });
  });

  app.delete("/api/cms/admin/media/:id", deleteLimiter, async (request, response) => {
    const id = request.params["id"] ?? "";
    if (!mediaFileId.test(id)) {
      response.status(400).json({ error: "The media ID is invalid." });
      return;
    }

    const resolvedDirectory = path.resolve(mediaDirectory);
    const filePath = path.resolve(resolvedDirectory, id);
    if (path.dirname(filePath) !== resolvedDirectory) {
      response.status(400).json({ error: "The media ID is invalid." });
      return;
    }

    try {
      await stat(filePath);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        response.status(404).json({ error: "Media file not found." });
        return;
      }
      throw error;
    }

    const url = `/uploads/${id}`;
    const usages = await findMediaReferences(pool, url);
    const confirmedUsed = request.query["confirm"] === "used";
    if (usages.length > 0 && !confirmedUsed) {
      response.status(409).json({
        error: "This file is still used by CMS content or built-in defaults.",
        usages,
      });
      return;
    }

    try {
      await unlink(filePath);
      response.json({ deleted: true, name: id });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        response.status(404).json({ error: "Media file not found." });
        return;
      }
      console.error("CMS media deletion failed:", error);
      response.status(500).json({ error: "The media file could not be deleted." });
    }
  });

  app.post("/api/cms/admin/media", (request, response, next) => {
    upload.single("file")(request, response, (error: unknown) => {
      if (error instanceof multer.MulterError) {
        response.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
          error: error.code === "LIMIT_FILE_SIZE"
            ? "Choose an image or video smaller than 100 MB."
            : "Upload one JPG, PNG, GIF, WebP, AVIF, MP4, or WebM file.",
        });
        return;
      }
      if (error) {
        next(error);
        return;
      }
      void finishUpload(request, response, mediaDirectory);
    });
  });
}

async function finishUpload(request: Request, response: Response, mediaDirectory: string) {
  const file = request.file;
  if (!file) {
    response.status(400).json({ error: "Choose an image or video to upload." });
    return;
  }

  try {
    const detectedType = await fileTypeFromFile(file.path);
    const extension = detectedType ? allowedTypes[detectedType.mime] : undefined;
    if (!detectedType || !extension) {
      await unlink(file.path);
      response.status(415).json({
        error: "The file contents are not a supported image or video. Use JPG, PNG, GIF, WebP, AVIF, MP4, or WebM.",
      });
      return;
    }

    const filename = `${randomUUID()}.${extension}`;
    await rename(file.path, path.join(mediaDirectory, filename));
    response.status(201).json({
      asset: {
        url: `/uploads/${filename}`,
        name: filename,
        mimeType: detectedType.mime,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    try {
      await unlink(file.path);
    } catch (cleanupError) {
      console.error("Could not clean up an incomplete CMS media upload:", cleanupError);
    }
    console.error("CMS media upload failed:", error);
    response.status(500).json({ error: "The media file could not be saved." });
  }
}
