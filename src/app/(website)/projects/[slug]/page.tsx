import "@/styles/v3/pages.css";
import "@/styles/v3/home.css";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/config/site";
import { getPublishedProject } from "@/features/projects/queries";
import { CaseStudy } from "@/features/v3/work/case-study";
import { listPublishedProjects } from "@/features/v3/work/queries";
import { absoluteUrl } from "@/lib/seo";

// rendered on first request, then cached for an hour; publishing in the admin revalidates it
export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) return {};
  const title = project.seoTitle || `${project.title}: case study`;
  const description = project.seoDescription || project.shortSummary;
  const image = project.socialImage || project.coverImage || project.cardImage;
  return {
    title: { absolute: `${title} | CodeWithSleek` },
    description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title,
      description,
      url: `/projects/${project.slug}`,
      type: "article",
      publishedTime: project.publishedAt?.toISOString(),
      modifiedTime: project.updatedAt.toISOString(),
      images: image
        ? [{ url: image.secureUrl, width: image.width ?? undefined, height: image.height ?? undefined, alt: image.altText ?? project.title }]
        : [siteConfig.socialImage],
    },
    twitter: { card: "summary_large_image", title, description, images: image ? [image.secureUrl] : [siteConfig.socialImage.url] },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getPublishedProject(slug), listPublishedProjects()]);
  if (!project) notFound();

  const at = all.findIndex((p) => p.slug === project.slug);
  const next = all.length > 1 && at !== -1 ? all[(at + 1) % all.length] : null;
  const image = project.socialImage || project.coverImage || project.cardImage;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "CreativeWork",
              name: project.title,
              description: project.seoDescription || project.shortSummary,
              url: absoluteUrl(`/projects/${project.slug}`),
              image: image?.secureUrl,
              datePublished: project.publishedAt?.toISOString(),
              dateModified: project.updatedAt.toISOString(),
              creator: { "@id": absoluteUrl("/#org") },
              author: { "@id": absoluteUrl("/founder#person") },
              keywords: project.technologies.map(({ technology }) => technology.name),
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
                { "@type": "ListItem", position: 2, name: "Work", item: absoluteUrl("/projects") },
                { "@type": "ListItem", position: 3, name: project.title, item: absoluteUrl(`/projects/${project.slug}`) },
              ],
            },
          ],
        }}
      />
      <CaseStudy project={project} next={next} />
    </>
  );
}
