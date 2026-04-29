import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { Users, ClipboardList, Star, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))"];

export default function FacultyDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ queues: 0, students: 0, pending: 0 });
  const [statusData, setStatusData] = useState<any[]>([]);
  const [hourlyData, setHourlyData] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      // Stats
      const { count: qCount } = await supabase.from("queues").select("*", { count: "exact", head: true }).eq("faculty_id", user.id);
      const { data: myQueues } = await supabase.from("queues").select("id").eq("faculty_id", user.id);
      const qIds = myQueues?.map(q => q.id) || [];
      let sCount = 0;
      if (qIds.length > 0) {
        const { count } = await supabase.from("bookings").select("*", { count: "exact", head: true }).in("queue_id", qIds).in("status", ["waiting", "in_progress"]);
        sCount = count || 0;
      }
      const { count: pCount } = await supabase.from("special_appointments").select("*", { count: "exact", head: true }).eq("faculty_id", user.id).eq("status", "pending");
      setStats({ queues: qCount || 0, students: sCount, pending: pCount || 0 });

      // Booking status breakdown
      if (qIds.length > 0) {
        const { data: allBookings } = await supabase.from("bookings").select("status, slot_time").in("queue_id", qIds);
        if (allBookings) {
          const statusMap: Record<string, number> = {};
          const hourMap: Record<string, number> = {};
          allBookings.forEach(b => {
            statusMap[b.status] = (statusMap[b.status] || 0) + 1;
            const hour = b.slot_time?.slice(0, 2);
            if (hour) hourMap[hour] = (hourMap[hour] || 0) + 1;
          });
          setStatusData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));
          setHourlyData(
            Object.entries(hourMap)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([hour, count]) => ({ hour: `${hour}:00`, count }))
          );
        }
      }
    };
    fetchAll();
  }, [user]);

  const cards = [
    { label: "My Queues", value: stats.queues, icon: <ClipboardList className="h-6 w-6" />, color: "text-primary", bg: "bg-primary/10" },
    { label: "Students Waiting", value: stats.students, icon: <Users className="h-6 w-6" />, color: "text-warning", bg: "bg-warning/10" },
    { label: "Pending Requests", value: stats.pending, icon: <Star className="h-6 w-6" />, color: "text-info", bg: "bg-info/10" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Faculty Dashboard</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {cards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
            className="rounded-xl bg-card p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-muted-foreground">{c.label}</p><p className="mt-1 text-3xl font-bold text-foreground">{c.value}</p></div>
              <div className={`rounded-xl p-3 ${c.bg} ${c.color}`}>{c.icon}</div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Peak Hours Chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="rounded-xl bg-card p-5 shadow-card">
          <h2 className="mb-4 text-lg font-semibold text-foreground flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> Peak Hours</h2>
          {hourlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={hourlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="hour" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No booking data yet</p>
          )}
        </motion.div>

        {/* Status Breakdown */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="rounded-xl bg-card p-5 shadow-card">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Booking Status Breakdown</h2>
          {statusData.length > 0 ? (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="60%" height={220}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {statusData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {statusData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="h-3 w-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground capitalize">{d.name}</span>
                    <span className="font-semibold text-foreground">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No booking data yet</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}
