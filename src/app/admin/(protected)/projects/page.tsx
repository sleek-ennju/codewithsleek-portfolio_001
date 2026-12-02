import Image from "next/image";
import Link from "next/link";

import { ADMIN_TZ } from "@/server/clock";
import { getDb } from "@/server/db";

const STATUS_LABEL: Record<string, string> = { PUBLISHED: "Published", DRAFT: "Draft", ARCHIVED: "Archived" };

/** Projects as cards with their image (5d): you recognise work by its picture faster than by its slug. */
export default async function AdminProjectsPage() {
  const projects = await getDb().project.findMany({
    orderBy: [{ displayOrder: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      shortSummary: true,
      status: true,
      year: true,
      featured: true,
      displayOrder: true,
      updatedAt: true,
      cardImage: { select: { secureUrl: true, altText: true } },
      coverImage: { select: { secureUrl: true, altText: true } },
    },
  });
  const published = projects.filter((p) => p.status === "PUBLISHED").length;
  const drafts = projects.filter((p) => p.status === "DRAFT").length;

  return (
    <main className="admin-main">
      <div className="admin-page-heading">
        <div>
          <h1>Projects</h1>
          <p>
            {projects.length
              ? `${published} published${drafts ? `, ${drafts} draft${drafts === 1 ? "" : "s"}` : ""}. Open one to edit its case study.`
              : "Your case studies live here."}
          </p>
        </div>
        <Link className="admin-primary-button adm-plus" href="/admin/projects/new">
          New project
        </Link>
      </div>
      {projects.length === 0 ? (
        <div className="admin-panel admin-empty-state">
          <strong>No projects yet.</strong>
          <p>Create the first case study. It starts as a private draft.</p>
        </div>
      ) : (
        <ul className="adm-project-grid">
          {projects.map((project) => {
            const img = project.cardImage ?? project.coverImage;
            return (
              <li key={project.id}>
                <Link href={`/admin/projects/${project.id}`} className="adm-project-card">
                  <span className="adm-project-media">
                    {img ? (
                      <Image src={img.secureUrl} alt="" fill sizes="(max-width: 700px) 100vw, 360px" />
                    ) : (
                      <span className="adm-project-blank" aria-hidden="true">
                        {project.title.slice(0, 1)}
                      </span>
                    )}
                    <span className="adm-project-status" data-status={project.status}>
                      {STATUS_LABEL[project.status] ?? project.status}
                    </span>
                    {project.featured && <span className="adm-project-featured">Featured #{project.displayOrder}</span>}
                  </span>
                  <span className="adm-project-body">
                    <strong>{project.title}</strong>
                    <span className="adm-project-sum">{project.shortSummary}</span>
                    <span className="adm-project-foot">
                      <span>{project.year}</span>
                      <span>
                        Updated{" "}
                        {project.updatedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: ADMIN_TZ })}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
