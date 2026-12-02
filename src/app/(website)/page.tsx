import "@/styles/v3/turn.css";
import "@/styles/v3/home.css";
import "@/styles/v3/bento.css";

import { getSiteSettings } from "@/features/settings/queries";
import { HomeSections, type ProofRow } from "@/features/v3/home-sections";
import { TurnSection } from "@/features/v3/turn/turn-section";
import { isDatabaseUnavailable, withDatabaseRetry } from "@/server/database-resilience";
import { getDb } from "@/server/db";

// rebuilt at most hourly; the admin's publish actions can revalidate it sooner
export const revalidate = 3600;

async function loadProof(): Promise<ProofRow[]> {
  try {
    return await withDatabaseRetry(() =>
      getDb().performanceAudit.findMany({
        where: {
          status: "SUCCEEDED",
          publicVisible: true,
          auditedAt: { not: null },
          project: { status: "PUBLISHED" },
        },
        orderBy: { auditedAt: "desc" },
        take: 6,
        select: {
          id: true,
          strategy: true,
          performanceScore: true,
          accessibilityScore: true,
          bestPracticesScore: true,
          seoScore: true,
          auditedAt: true,
          source: true,
          project: { select: { title: true, slug: true } },
        },
      }),
    );
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    console.warn("[website:home] proof unavailable, the section is hidden");
    return [];
  }
}

export default async function Home() {
  const [proof, settings] = await Promise.all([loadProof(), getSiteSettings()]);
  return (
    <>
      <TurnSection />
      <HomeSections proof={proof} email={settings.contactEmail} bookingUrl={settings.bookingUrl || null} />
    </>
  );
}
