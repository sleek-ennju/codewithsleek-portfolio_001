/** Admin nav icons: one drawn family, 20px grid, 1.5px stroke, round joins. */
const paths: Record<string, string> = {
  overview: "M3.5 3.5h5.5v5.5H3.5zM11 3.5h5.5v5.5H11zM3.5 11h5.5v5.5H3.5zM11 11h5.5v5.5H11z",
  projects: "M10 3 17 6.5 10 10 3 6.5 10 3ZM3 10l7 3.5 7-3.5M3 13.5 10 17l7-3.5",
  media: "M3.5 4.5h13v11h-13zM3.5 13l4-4 3 3 2-2 4 4M12.5 8.2a.7.7 0 1 0 0-.01",
  enquiries: "M3.5 5.5h13v9h-13zM3.5 11h3.8l1.2 1.8h3l1.2-1.8h3.8",
  audits: "M3 12.5h3l2-6 3.5 9 2-5h3.5",
  testimonials: "M4 13.5V9.8c0-2.2 1.2-3.6 3.3-4.3M4 9.6h3.3v3.9H4zM11 13.5V9.8c0-2.2 1.2-3.6 3.3-4.3M11 9.6h3.3v3.9H11z",
  technologies: "M6 6h8v8H6zM8 3v3M12 3v3M8 14v3M12 14v3M3 8h3M3 12h3M14 8h3M14 12h3",
  settings: "M4 5.5h7M14 5.5h2M4 10h2M9 10h7M4 14.5h9M16 14.5h0M11 4v3M6 8.5v3M13 13v3",
};

export type AdminIconName = keyof typeof paths;

export function AdminIcon({ name }: { name: AdminIconName }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" className="adm-icon">
      <path d={paths[name]} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
