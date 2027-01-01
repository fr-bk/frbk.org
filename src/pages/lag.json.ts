import type { APIRoute } from "astro";
import { sanityClient } from "sanity:client";
import { teamsQuery } from "../lib/queries.js";
import { teamSummary } from "../lib/teams.js";

export const GET: APIRoute = async () => {
  const teams = await sanityClient.fetch(teamsQuery, {}, { perspective: "published", stega: false });

  return Response.json({
    oppdatert: new Date().toISOString().slice(0, 10),
    lag: (teams ?? []).map(teamSummary),
  });
};
