import { cache } from "react";

import { isDatabaseUnavailable, withDatabaseRetry } from "@/server/database-resilience";
import { getDb } from "@/server/db";

const imageSelect = { secureUrl: true, altText: true, width: true, height: true } as const;

/** Every published project, in the admin's display order. Empty (not an error) when the database is down. */
export const listPublishedProjects = cache(async () => {
  try {
    return await withDatabaseRetry(() =>
      getDb().project.findMany({
        where: { status: "PUBLISHED" },
        orderBy: [{ displayOrder: "asc" }, { publishedAt: "desc" }],
        select: {
          id: true,
          slug: true,
          title: true,
          shortSummary: true,
          projectType: true,
          year: true,
          industries: true,
          cardImage: { select: imageSelect },
          coverImage: { select: imageSelect },
          technologies: {
            orderBy: { position: "asc" },
            take: 5,
            select: { technology: { select: { id: true, name: true } } },
          },
        },
      }),
    );
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    console.warn("[website:projects] database unavailable, showing an empty index");
    return [];
  }
});

export type ProjectListItem = Awaited<ReturnType<typeof listPublishedProjects>>[number];
