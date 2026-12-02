// The admin still loads v2's stylesheet underneath; admin.css re-skins it in the v3 world.
import "../globals.css";
// v3 admin re-skin, loaded after v2's styles so it restyles the shared admin vocabulary (phase 5b)
import "@/styles/admin/admin.css";
// 5d: toasts, the enquiries inbox, the lit sign-in mark and the per-screen polish
import "@/styles/admin/polish.css";
// 5d round 2: room in Enquiries, the rail, audit rings, pages that come alive
import "@/styles/admin/alive.css";

import { Toaster } from "@/components/admin/toast";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <div className="adm-toast-root">
        <Toaster />
      </div>
    </>
  );
}
