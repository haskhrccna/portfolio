import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Activity,
  Archive,
  BarChart3,
  Database,
  ExternalLink,
  FolderOpen,
  Image,
  LogOut,
  Mail,
  Menu,
  Settings,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { VisitorsChart } from "@/components/admin/VisitorsChart";
import { KeyIndicators } from "@/components/admin/KeyIndicators";
import { AudienceBreakdown } from "@/components/admin/AudienceBreakdown";
import { ContactMessages } from "@/components/admin/ContactMessages";
import { DataExport } from "@/components/admin/DataExport";
import { VisitorManagement } from "@/components/admin/VisitorManagement";
import { ActivityLog } from "@/components/admin/ActivityLog";
import { PhotoGallery } from "@/components/admin/PhotoGallery";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { BackupRestore } from "@/components/admin/BackupRestore";
import type { VisitorRow } from "@/components/admin/analytics";

type SectionId =
  | "overview"
  | "visitors"
  | "activity"
  | "messages"
  | "media"
  | "gallery"
  | "backup"
  | "export"
  | "settings";

const NAV: { group: string; items: { id: SectionId; label: string; icon: LucideIcon }[] }[] = [
  {
    group: "Insights",
    items: [
      { id: "overview", label: "Overview", icon: BarChart3 },
      { id: "visitors", label: "Visitors", icon: Users },
      { id: "activity", label: "Activity", icon: Activity },
    ],
  },
  { group: "Inbox", items: [{ id: "messages", label: "Messages", icon: Mail }] },
  {
    group: "Content",
    items: [
      { id: "media", label: "Media library", icon: FolderOpen },
      { id: "gallery", label: "Project photos", icon: Image },
    ],
  },
  {
    group: "System",
    items: [
      { id: "backup", label: "Backup", icon: Archive },
      { id: "export", label: "Export", icon: Database },
      { id: "settings", label: "Settings", icon: Settings },
    ],
  },
];

const TITLES: Record<SectionId, { title: string; subtitle: string }> = {
  overview: { title: "Overview", subtitle: "How your portfolio is doing" },
  visitors: { title: "Visitors", subtitle: "Every recorded visit" },
  activity: { title: "Activity", subtitle: "Recent events on the site" },
  messages: { title: "Messages", subtitle: "Notes sent through the contact form" },
  media: { title: "Media library", subtitle: "Images used across the site" },
  gallery: { title: "Project photos", subtitle: "Photos shown in the project gallery" },
  backup: { title: "Backup", subtitle: "Save and restore site data" },
  export: { title: "Export", subtitle: "Download data as files" },
  settings: { title: "Settings", subtitle: "Site options" },
};

const Admin = () => {
  const navigate = useNavigate();
  const [section, setSection] = useState<SectionId>("overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  // Stays false until the signed-in user is confirmed as an admin, so the
  // dashboard (and its data requests) never render for anyone else.
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        navigate("/login");
        return;
      }

      const { data: isAdmin, error } = await supabase.rpc("is_admin", { user_id: user.id });
      if (error || !isAdmin) {
        toast.error("Unauthorized access");
        await supabase.auth.signOut();
        navigate("/");
        return;
      }

      setEmail(user.email ?? null);
      setIsAuthorized(true);
    };

    checkAuth();
  }, [navigate]);

  const { data: visitorData, isLoading } = useQuery({
    queryKey: ["visitor-data"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitors")
        .select("*")
        .order("visited_at", { ascending: false });
      if (error) throw error;
      return data as VisitorRow[];
    },
    enabled: isAuthorized,
  });

  const { data: messageCount } = useQuery({
    queryKey: ["admin-message-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("contact_messages")
        .select("*", { count: "exact", head: true });
      if (error) throw error;
      return count ?? 0;
    },
    enabled: isAuthorized,
  });

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Couldn't sign out. Please try again.");
      return;
    }
    toast.success("Signed out");
    navigate("/");
  };

  if (!isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <div className="flex items-center gap-3 text-stone">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
          Checking access…
        </div>
      </div>
    );
  }

  const visitors = visitorData ?? [];

  const navList = (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-6">
      {NAV.map(({ group, items }) => (
        <div key={group}>
          <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.2em] text-stone/70">
            {group}
          </p>
          <ul className="space-y-1">
            {items.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSection(id);
                      setMenuOpen(false);
                    }}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-gold/15 text-gold-soft"
                        : "text-stone hover:bg-ivory/5 hover:text-ivory"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="flex-1 text-left">{label}</span>
                    {id === "messages" && !!messageCount && (
                      <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-semibold text-ink">
                        {messageCount}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-gold/10 px-6 py-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 font-display text-sm text-gold">
          HA
        </span>
        <div>
          <p className="font-display text-base leading-tight text-ivory">Hassan Adam</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-stone">Portfolio admin</p>
        </div>
      </div>
      {navList}
      <div className="space-y-1 border-t border-gold/10 px-3 py-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone transition-colors hover:bg-ivory/5 hover:text-ivory"
        >
          <ExternalLink className="h-4 w-4" />
          View site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-stone transition-colors hover:bg-ivory/5 hover:text-ivory"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
        {email && <p className="truncate px-3 pt-2 text-xs text-stone/70">{email}</p>}
      </div>
    </div>
  );

  const { title, subtitle } = TITLES[section];

  return (
    <div className="admin-shell min-h-screen bg-ink">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(198,164,106,0.10),transparent_55%)]"
      />

      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-gold/10 bg-navy/80 backdrop-blur lg:block">
        {sidebar}
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 border-gold/10 bg-navy p-0 text-ivory">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>

      <div className="relative lg:pl-64">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-gold/10 bg-ink/80 px-4 py-4 backdrop-blur md:px-8">
          <button
            type="button"
            className="rounded-lg p-2 text-ivory hover:bg-ivory/5 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl text-ivory">{title}</h1>
            <p className="text-sm text-stone">{subtitle}</p>
          </div>
        </header>

        <main className="space-y-6 px-4 py-6 md:px-8 md:py-8">
          {section === "overview" &&
            (isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="admin-card h-32 animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                <KeyIndicators visitors={visitors} />
                <VisitorsChart visitors={visitors} />
                <AudienceBreakdown visitors={visitors} />
              </>
            ))}
          {section === "visitors" && <VisitorManagement />}
          {section === "activity" && <ActivityLog />}
          {section === "messages" && <ContactMessages />}
          {section === "media" && <MediaLibrary />}
          {section === "gallery" && <PhotoGallery />}
          {section === "backup" && <BackupRestore />}
          {section === "export" && <DataExport />}
          {section === "settings" && (
            <div className="admin-card p-6">
              <AdminSettings />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default Admin;
