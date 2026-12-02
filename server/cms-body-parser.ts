import express, { type RequestHandler } from "express";

export const cmsJsonBodyParser: RequestHandler = (request, response, next) => {
  const path = request.path;
  const isPageSave = request.method === "PUT" && /^\/api\/cms\/admin\/pages\/[^/]+$/.test(path);
  const isCollectionSave = request.method === "PUT" && /^\/api\/cms\/admin\/collections\/[^/]+$/.test(path);
  const isGlobalSave = request.method === "PUT" && /^\/api\/cms\/admin\/globals\/[^/]+$/.test(path);
  const limit = isPageSave ? "410kb" : isCollectionSave ? "710kb" : isGlobalSave ? "110kb" : "12kb";

  express.json({ limit })(request, response, next);
};
