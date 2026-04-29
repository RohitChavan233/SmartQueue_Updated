import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { CalendarClock, ClipboardList, Clock, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ active: 0, completed: 0, upcoming: 0, special: 0 });
  const [activeBookings, setActiveBookings] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: bookings } = await supabase
        .from("bookings")
        .select("*, queues(*)")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false });

      const active = bookings?.filter((b) => b.status === "waiting" || b.status === "in_progress") || [];
      const completed = bookings?.filter((b) => b.status === "completed") || [];

      const { count: specialCount } = await supabase
        .from("special_appointments")
        .select("*", { count: "exact", head: true })
        .eq("student_id", user.id)
        .eq("status", "pending");

      setStats({
        active: active.length,
        completed: completed.length,
        upcoming: active.length,
        special: specialCount || 0,
      });
      setActiveBookings(active.slice(0, 3));
    };
    fetchData();

    // Realtime subscription for bookings
    const channel = supabase
      .channel("student-bookings")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `student_id=eq.${user.id}` }, () => {
        fetchData();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const statCards = [
    { label: "Active Bookings", value: stats.active, icon: <CalendarClock className="h-6 w-6" />, color: "text-primary", bg: "bg-primary/10" },
    { label: "Completed", value: stats.completed, icon: <ClipboardList className="h-6 w-6" />, color: "text-success", bg: "bg-success/10" },
    { label: "Upcoming", value: stats.upcoming, icon: <Clock className="h-6 w-6" />, color: "text-info", bg: "bg-info/10" },
    { label: "Special Requests", value: stats.special, icon: <Star className="h-6 w-6" />, color: "text-warning", bg: "bg-warning/10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Welcome back! 👋</h1>
        <p className="text-muted-foreground">Here's your queue overview</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="rounded-xl bg-card p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-3xl font-bold text-foreground">{card.value}</p>
              </div>
              <div className={`rounded-xl p-3 ${card.bg} ${card.color}`}>{card.icon}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          to="/student/book"
          className="flex items-center gap-4 rounded-xl bg-card p-5 shadow-card transition-all hover:shadow-elevated"
        >
          <div className="rounded-xl gradient-primary p-3 text-primary-foreground">
            <CalendarClock className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Book a Queue Slot</h3>
            <p className="text-sm text-muted-foreground">Find available slots and book now</p>
          </div>
        </Link>
        <Link
          to="/student/special"
          className="flex items-center gap-4 rounded-xl bg-card p-5 shadow-card transition-all hover:shadow-elevated"
        >
          <div className="rounded-xl gradient-accent p-3 text-accent-foreground">
            <Star className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Special Appointment</h3>
            <p className="text-sm text-muted-foreground">Request a special meeting with faculty</p>
          </div>
        </Link>
      </div>

      {/* Active Bookings */}
      {activeBookings.length > 0 && (
        <div className="rounded-xl bg-card p-5 shadow-card">
          <h3 className="mb-4 text-lg font-semibold text-foreground">Your Active Bookings</h3>
          <div className="space-y-3">
            {activeBookings.map((booking) => (
              <div key={booking.id} className="flex items-center justify-between rounded-lg bg-secondary/50 p-4">
                <div>
                  <p className="font-medium text-foreground">{booking.queues?.title || "Queue"}</p>
                  <p className="text-sm text-muted-foreground">
                    {booking.slot_date} at {booking.slot_time}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {booking.position && (
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
                      #{booking.position}
                    </span>
                  )}
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                    booking.status === "in_progress" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                  }`}>
                    {booking.status === "in_progress" ? "Your Turn!" : "Waiting"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
