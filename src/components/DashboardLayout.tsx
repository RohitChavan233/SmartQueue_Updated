import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  CalendarClock,
  History,
  Star,
  MessageSquareWarning,
  Bell,
  Settings,
  LogOut,
  Users,
  ClipboardList,
  BarChart3,
  UserPlus,
  Menu,
  X,
  CalendarDays,
  Megaphone,
  MessageCircle,
  Activity,
} from "lucide-react";
import { useEffect, useState } from "react";

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
}

const studentNav: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Book Queue", to: "/student/book", icon: <CalendarClock className="h-5 w-5" /> },
  { label: "My Bookings", to: "/student/bookings", icon: <ClipboardList className="h-5 w-5" /> },
  { label: "History", to: "/student/history", icon: <History className="h-5 w-5" /> },
  { label: "Special Appointment", to: "/student/special", icon: <Star className="h-5 w-5" /> },
  { label: "Feedback", to: "/student/feedback", icon: <MessageCircle className="h-5 w-5" /> },
  { label: "Complaints", to: "/student/complaints", icon: <MessageSquareWarning className="h-5 w-5" /> },
  { label: "Notifications", to: "/student/notifications", icon: <Bell className="h-5 w-5" /> },
  { label: "Profile", to: "/student/profile", icon: <Settings className="h-5 w-5" /> },
];

const facultyNav: NavItem[] = [
  { label: "Dashboard", to: "/faculty", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Manage Queues", to: "/faculty/queues", icon: <ClipboardList className="h-5 w-5" /> },
  { label: "Students in Queue", to: "/faculty/students", icon: <Users className="h-5 w-5" /> },
  { label: "Special Requests", to: "/faculty/special", icon: <Star className="h-5 w-5" /> },
  { label: "Calendar", to: "/faculty/calendar", icon: <CalendarDays className="h-5 w-5" /> },
  { label: "Announcements", to: "/faculty/announcements", icon: <Megaphone className="h-5 w-5" /> },
  { label: "Reports", to: "/faculty/reports", icon: <BarChart3 className="h-5 w-5" /> },
];

const adminNav: NavItem[] = [
  { label: "Dashboard", to: "/admin", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Create Faculty", to: "/admin/create-faculty", icon: <UserPlus className="h-5 w-5" /> },
  { label: "All Faculty", to: "/admin/faculty", icon: <Users className="h-5 w-5" /> },
  { label: "Complaints", to: "/admin/complaints", icon: <MessageSquareWarning className="h-5 w-5" /> },
  { label: "Analytics", to: "/admin/analytics", icon: <BarChart3 className="h-5 w-5" /> },
  { label: "Activity Logs", to: "/admin/activity", icon: <Activity className="h-5 w-5" /> },
];

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { role, user, signOut } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);

  const navItems = role === "super_admin" ? adminNav : role === "admin_faculty" ? facultyNav : studentNav;
  const roleLabel = role === "super_admin" ? "Super Admin" : role === "admin_faculty" ? "Faculty" : "Student";

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    import("@/integrations/supabase/client").then(({ supabase }) => {
      supabase.from("profiles").select("avatar_url").eq("user_id", user.id).maybeSingle()
        .then(({ data }) => { if (!cancelled) setAvatar(data?.avatar_url || null); });
    });
    return () => { cancelled = true; };
  }, [user, location.pathname]);

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-foreground/20 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-card border-r border-border transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎓</span>
            <span className="font-bold text-foreground">SmartQueue</span>
          </div>
          <button className="lg:hidden text-muted-foreground" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-border">
          <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            {roleLabel}
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/10 transition-all"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top navbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/80 px-4 backdrop-blur-md">
          <button className="lg:hidden text-foreground" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-6 w-6" />
          </button>
          <div className="hidden lg:block">
            <h2 className="text-lg font-semibold text-foreground">
              {navItems.find((n) => n.to === location.pathname)?.label || "Dashboard"}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full gradient-primary flex items-center justify-center text-base font-bold text-primary-foreground">
                {avatar || user?.email?.[0]?.toUpperCase() || "U"}
              </div>
              <span className="hidden text-sm font-medium text-foreground sm:block">
                {user?.user_metadata?.full_name || user?.email}
              </span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
