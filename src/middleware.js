import { defineMiddleware } from "astro:middleware";
import { waitUntil } from "@vercel/functions";
import { countPage } from "./lib/visits.js";

const pages = new Set(["/", "/nyheter", "/nyheter/[slug]", "/[slug]", "/personvern"]);

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const { request, routePattern, url } = context;
  if (
    process.env.VERCEL_ENV === "production" &&
    url.hostname === "frbk.org" &&
    request.method === "GET" &&
    response.status === 200 &&
    pages.has(routePattern.replace(/\/$/, "") || "/") &&
    response.headers.get("content-type")?.startsWith("text/html") &&
    !/prefetch/i.test(request.headers.get("sec-purpose") || request.headers.get("purpose") || "") &&
    !/bot|crawler|spider|preview|headless|curl\/|wget\//i.test(request.headers.get("user-agent") || "")
  ) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    waitUntil(countPage(path).catch(error => console.warn("Teljar:", error.name)));
  }
  return response;
});
