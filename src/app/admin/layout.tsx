// The admin still loads v2's stylesheet underneath; admin.css re-skins it in the v3 world.
import "../globals.css";
// v3 admin re-skin, loaded after v2's styles so it restyles the shared admin vocabulary (phase 5b)
import "@/styles/admin/admin.css";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
