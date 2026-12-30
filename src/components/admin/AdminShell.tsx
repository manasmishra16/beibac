"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Boxes,
  Calendar,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Factory,
  FileText,
  FolderArchive,
  FolderKanban,
  Globe,
  Handshake,
  Hash,
  IdCard,
  Image as ImageIcon,
  Inbox,
  Layers,
  LayoutDashboard,
  ListChecks,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareQuote,
  Moon,
  Newspaper,
  Package,
  Palette,
  PenSquare,
  Plus,
  QrCode,
  Ruler,
  Scissors,
  Search,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Sun,
  TrendingUp,
  Truck,
  User,
  Users,
  Video,
  Wallet,
  X,
} from "lucide-react";
import type { AppRole } from "@/lib/supabase/database.types";
import { BeibacWordmark } from "@/components/brand/BeibacWordmark";
import { AdminCommandPalette } from "@/components/admin/AdminCommandPalette";
import { AdminFloatingCopilot } from "@/components/admin/intelligence/AdminFloatingCopilot";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  adminOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Workspace",
    items: [
      { label: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
      { label: "My Tasks", href: "/admin/upcoming-work", icon: ListChecks },
      { label: "Calendar", href: "/admin/calendar", icon: Calendar },
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
    ],
  },
  {
    title: "Work Management",
    items: [
      { label: "Projects", href: "/admin/projects", icon: FolderKanban },
      { label: "Previous Work", href: "/admin/previous-work", icon: FolderArchive },
      { label: "Upcoming Work", href: "/admin/upcoming-work", icon: CalendarClock },
      { label: "Events", href: "/admin/events", icon: Calendar },
      { label: "Meetings", href: "/admin/calendar?category=MEETING", icon: Video },
    ],
  },
  {
    title: "Product & Atelier",
    items: [
      { label: "Product Studio", href: "/admin/products", icon: Package },
      { label: "Collections", href: "/admin/collections", icon: Layers },
      { label: "Inventory", href: "/admin/inventory", icon: Boxes, adminOnly: true },
      { label: "Raw Materials", href: "/admin/materials", icon: Scissors, adminOnly: true },
      { label: "Production", href: "/admin/production", icon: Factory, adminOnly: true },
      { label: "Quality Control", href: "/admin/quality", icon: ClipboardCheck },
      { label: "Orders & POS", href: "/admin/orders", icon: ShoppingBag, adminOnly: true },
      { label: "Custom Orders", href: "/admin/custom-orders", icon: Ruler, adminOnly: true },
    ],
  },
  {
    title: "Website Studio",
    items: [
      { label: "Website Overview", href: "/admin/website", icon: Globe },
      { label: "Visual Editor", href: "/admin/website/editor", icon: Layers },
      { label: "Pages & Builder", href: "/admin/website/pages", icon: BookOpen },
      { label: "Press Kit & PDFs", href: "/admin/website/press-kit", icon: FileText, adminOnly: true },
      { label: "Link Hub (/links)", href: "/admin/website/link-hub", icon: Globe },
      { label: "Media Library", href: "/admin/media", icon: ImageIcon },
    ],
  },
  {
    title: "Growth Studio",
    items: [
      { label: "Growth Overview", href: "/admin/growth", icon: TrendingUp },
      { label: "Social Accounts", href: "/admin/growth/accounts", icon: Share2, adminOnly: true },
      { label: "Content Calendar", href: "/admin/growth/calendar", icon: Calendar },
      { label: "Post Composer", href: "/admin/growth/composer", icon: PenSquare },
      { label: "Creative Studio", href: "/admin/growth/creative-studio", icon: Palette },
      { label: "Campaigns", href: "/admin/growth/campaigns", icon: Megaphone },
      { label: "Website Analytics", href: "/admin/growth/website-analytics", icon: BarChart3 },
      { label: "Social Analytics", href: "/admin/growth/analytics", icon: Activity },
      { label: "Captions & Hashtags", href: "/admin/growth/hashtags", icon: Hash },
      { label: "QR Campaigns", href: "/admin/growth/qr-campaigns", icon: QrCode },
      { label: "Digital Card (/card)", href: "/admin/growth/business-card", icon: IdCard },
      { label: "Media Coverage", href: "/admin/growth/media-coverage", icon: Newspaper },
      { label: "Brand Mentions", href: "/admin/growth/mentions", icon: MessageSquareQuote },
      { label: "Opportunities", href: "/admin/growth/opportunities", icon: Sparkles },
      { label: "Growth Reports", href: "/admin/growth/reports", icon: FileText, adminOnly: true },
      { label: "Growth Settings", href: "/admin/growth/settings", icon: Settings, adminOnly: true },
    ],
  },
  {
    title: "Business",
    items: [
      { label: "Enquiries", href: "/admin/enquiries", icon: Inbox, adminOnly: true },
      { label: "Collaborations", href: "/admin/collaborations", icon: Handshake, adminOnly: true },
      { label: "Contacts", href: "/admin/contacts", icon: Users, adminOnly: true },
      { label: "Suppliers", href: "/admin/suppliers", icon: Truck, adminOnly: true },
      { label: "Finance", href: "/admin/finance", icon: Wallet, adminOnly: true },
      { label: "Invoices", href: "/admin/invoices", icon: FileText, adminOnly: true },
      { label: "Analytics & Reports", href: "/admin/analytics", icon: BarChart3, adminOnly: true },
    ],
  },
  {
    title: "BEIBAC Intelligence",
    items: [
      { label: "Morning Briefing", href: "/admin/intelligence", icon: Sparkles },
      { label: "AI Chat", href: "/admin/intelligence/chat", icon: Bot },
      { label: "Business Insights", href: "/admin/intelligence/insights", icon: TrendingUp },
      { label: "Proposals & Reports", href: "/admin/intelligence/reports", icon: FileText, adminOnly: true },
      { label: "Knowledge Centre", href: "/admin/intelligence/knowledge", icon: BookOpen },
      { label: "Content & Events AI", href: "/admin/intelligence/content", icon: PenSquare },
      { label: "Meeting Assistant", href: "/admin/intelligence/meetings", icon: ClipboardCheck },
      { label: "Audit & History", href: "/admin/intelligence/history", icon: Activity },
      { label: "AI Settings", href: "/admin/intelligence/settings", icon: Settings, adminOnly: true },
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Document Vault", href: "/admin/media?bucket=private", icon: Lock, adminOnly: true },
      { label: "Team", href: "/admin/settings#rbac", icon: Users, adminOnly: true },
      { label: "Activity Logs", href: "/admin/activity", icon: Activity, adminOnly: true },
      { label: "Settings", href: "/admin/settings", icon: Settings, adminOnly: true },
    ],
  },
];

const SIDEBAR_STORAGE_KEY = "beibac-admin-sidebar-collapsed";
const THEME_STORAGE_KEY = "beibac-admin-theme";

export function AdminShell({
  userEmail,
  fullName,
  roles,
  children,
}: {
  userEmail: string;
  fullName: string;
  roles: AppRole[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = roles.includes("SUPER_ADMIN") || roles.includes("ADMIN");

  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const activeNavRef = useRef<HTMLAnchorElement | null>(null);

  // Automatically reveal the active sidebar item if it sits below the fold
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      activeNavRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  // Hydrate persistent sidebar & theme preferences
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1") {
          setCollapsed(true);
        }
        const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === "dark" || savedTheme === "light") {
          setTheme(savedTheme);
        }
      } catch {
        // ignore
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Fetch unread notifications count
  useEffect(() => {
    const id = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/notifications");
        const data = (await res.json()) as { ok?: boolean; unreadCount?: number };
        if (res.ok && data.ok) {
          setUnreadCount(data.unreadCount ?? 0);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/admin/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = (fullName || userEmail)
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");

  return (
    <div
      data-admin-theme={theme}
      className="admin-hq min-h-screen flex transition-colors duration-200"
    >
      {/* Desktop Collapsible Grouped Sidebar */}
      <aside
        aria-label="Admin Navigation"
        className={cn(
          "hidden lg:flex flex-col justify-between bg-[var(--admin-sidebar)] text-[var(--admin-sidebar-text)] border-r border-white/10 transition-[width] duration-200 shrink-0 sticky top-0 h-dvh min-h-0",
          collapsed ? "w-[74px]" : "w-[264px]"
        )}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2">
            {!collapsed && (
              <Link href="/admin/dashboard" aria-label="BEIBAC Admin HQ">
                <BeibacWordmark tone="light" />
              </Link>
            )}
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 text-ivory/75 hover:text-gold transition-colors cursor-pointer mx-auto lg:mx-0"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <nav
            data-lenis-prevent
            className="flex-1 overflow-y-auto overscroll-contain py-4 px-2.5 space-y-5"
          >
            {NAV_GROUPS.map((group) => {
              const visibleItems = group.items.filter(
                (i) => !i.adminOnly || isAdmin
              );
              if (visibleItems.length === 0) return null;

              return (
                <div key={group.title} className="space-y-1">
                  {!collapsed && (
                    <p className="px-2.5 pb-1 text-[0.65rem] uppercase tracking-[0.18em] text-ivory/70 font-semibold">
                      {group.title}
                    </p>
                  )}
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const baseHref = item.href.split("?")[0].split("#")[0];
                    const active =
                      pathname === baseHref &&
                      !item.href.includes("#") &&
                      !item.href.includes("?");

                    return (
                      <Link
                        key={`${group.title}-${item.label}`}
                        ref={active ? activeNavRef : undefined}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2.5 px-2.5 py-2 text-[0.83rem] transition-colors",
                          active
                            ? "bg-burgundy text-ivory font-medium"
                            : "text-ivory/80 hover:bg-white/8 hover:text-ivory"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" />
                          {!collapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!collapsed && item.badge && (
                          <span className="text-[0.6rem] uppercase tracking-[0.12em] text-ivory/70 shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="Logout"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs uppercase tracking-[0.15em] text-ivory/80 hover:bg-burgundy hover:text-ivory transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" />
            {!collapsed && <span>{loggingOut ? "Signing Out..." : "Logout"}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Enterprise Header Bar */}
        <header className="sticky top-0 z-30 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 text-[var(--admin-text)] hover:text-[var(--admin-accent)] cursor-pointer"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 admin-surface-alt text-xs text-[var(--admin-text-muted)] hover:border-[var(--admin-accent)] transition-colors cursor-pointer min-w-0 max-w-[128px] sm:max-w-xs"
            >
              <Search className="w-3.5 h-3.5 text-[var(--admin-accent)] shrink-0" aria-hidden="true" />
              <span className="truncate sm:hidden">Search...</span>
              <span className="truncate hidden sm:inline">Command Centre...</span>
              <kbd className="hidden sm:inline text-[0.68rem] text-[var(--admin-text-muted)] ml-2 font-sans">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Quick Create Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickCreateOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-burgundy text-ivory text-xs uppercase tracking-[0.14em] hover:bg-burgundy-deep transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Quick Create</span>
              </button>
              {quickCreateOpen && (
                <div
                  className="absolute right-0 mt-2 w-52 admin-card shadow-xl py-1.5 z-40"
                  onMouseLeave={() => setQuickCreateOpen(false)}
                >
                  <Link
                    href="/admin/projects?new=1"
                    onClick={() => setQuickCreateOpen(false)}
                    className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                  >
                    New Project
                  </Link>
                  <Link
                    href="/admin/previous-work?new=1"
                    onClick={() => setQuickCreateOpen(false)}
                    className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                  >
                    Record Previous Work
                  </Link>
                  <Link
                    href="/admin/upcoming-work?new=1"
                    onClick={() => setQuickCreateOpen(false)}
                    className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                  >
                    Add Upcoming Work / Task
                  </Link>
                  <Link
                    href="/admin/events"
                    onClick={() => setQuickCreateOpen(false)}
                    className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                  >
                    Schedule Event
                  </Link>
                  <Link
                    href="/admin/media"
                    onClick={() => setQuickCreateOpen(false)}
                    className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                  >
                    Upload Media / Vault File
                  </Link>
                  {isAdmin && (
                    <>
                      <div className="my-1 border-t border-[var(--admin-border)]" />
                      <Link
                        href="/admin/finance?new=1"
                        onClick={() => setQuickCreateOpen(false)}
                        className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                      >
                        Record Transaction
                      </Link>
                      <Link
                        href="/admin/invoices?new=1"
                        onClick={() => setQuickCreateOpen(false)}
                        className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                      >
                        New Branded Invoice
                      </Link>
                      <Link
                        href="/admin/contacts?new=1"
                        onClick={() => setQuickCreateOpen(false)}
                        className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                      >
                        Add CRM Contact
                      </Link>
                      <Link
                        href="/admin/products?new=1"
                        onClick={() => setQuickCreateOpen(false)}
                        className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                      >
                        New Product / SKU
                      </Link>
                      <Link
                        href="/admin/orders?pos=1"
                        onClick={() => setQuickCreateOpen(false)}
                        className="block px-4 py-2 text-xs hover:bg-[var(--admin-accent-soft)]"
                      >
                        Exhibition Quick Sale
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              title={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
              className="p-2 border border-[var(--admin-border-strong)] text-[var(--admin-text)] hover:border-[var(--admin-accent)] transition-colors cursor-pointer"
            >
              {theme === "light" ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4 text-gold" aria-hidden="true" />
              )}
            </button>

            {/* Notifications Link */}
            <Link
              href="/admin/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative p-2 border border-[var(--admin-border-strong)] text-[var(--admin-text)] hover:border-[var(--admin-accent)] transition-colors"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-burgundy text-ivory text-[0.6rem] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              href="/"
              title="View Public Website"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-accent)]"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Site</span>
            </Link>

            <Link
              href="/admin/profile"
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 border border-[var(--admin-border-strong)] text-xs hover:border-[var(--admin-accent)]"
            >
              <span className="w-6 h-6 bg-burgundy text-ivory text-[0.65rem] font-semibold flex items-center justify-center">
                {initials || <User className="w-3 h-3" aria-hidden="true" />}
              </span>
              <span className="hidden xl:inline max-w-[120px] truncate">
                {fullName || userEmail}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Admin Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--admin-surface)] border-t border-[var(--admin-border-strong)] grid grid-cols-5 py-1.5 px-1"
      >
        {[
          { label: "Home", href: "/admin/dashboard", icon: LayoutDashboard },
          { label: "Projects", href: "/admin/projects", icon: FolderKanban },
          { label: "Upcoming", href: "/admin/upcoming-work", icon: CalendarClock },
          { label: "Calendar", href: "/admin/calendar", icon: Calendar },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-1 text-[0.65rem]",
                active
                  ? "text-[var(--admin-accent)] font-semibold"
                  : "text-[var(--admin-text-muted)]"
              )}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[0.65rem] text-[var(--admin-text-muted)] cursor-pointer"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin Mobile Navigation"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div className="w-72 bg-[var(--admin-sidebar)] text-[var(--admin-sidebar-text)] flex flex-col justify-between p-5 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/15">
                <BeibacWordmark tone="light" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close admin navigation"
                  className="p-1.5 text-ivory hover:text-gold cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-4 space-y-5">
                {NAV_GROUPS.map((g) => (
                  <div key={g.title} className="space-y-1">
                    <p className="px-2 text-[0.65rem] uppercase tracking-[0.18em] text-ivory/70 font-semibold">
                      {g.title}
                    </p>
                    {g.items
                      .filter((i) => !i.adminOnly || isAdmin)
                      .map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={`${g.title}-${item.label}`}
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-between px-2.5 py-2 text-xs text-ivory/85 hover:bg-white/10"
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="w-4 h-4 text-gold" aria-hidden="true" />
                              <span>{item.label}</span>
                            </span>
                            {item.badge && (
                              <span className="text-[0.58rem] uppercase text-ivory/45">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-6 w-full flex items-center gap-3 px-3 py-3 text-xs uppercase tracking-[0.16em] bg-burgundy text-ivory cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
          <div
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/60"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Global Ctrl+K Command Centre */}
      <AdminCommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Context-Aware Floating BEIBAC Intelligence Copilot */}
      <AdminFloatingCopilot />
    </div>
  );
}
