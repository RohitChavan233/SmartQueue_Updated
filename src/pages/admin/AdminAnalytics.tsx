import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { BarChart3, Users, TrendingUp, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))"];

export default function AdminAnalytics() {
  const [stats, setStats] = useState({ totalBookings: 0, totalQueues: 0, totalStudents: 0, totalFaculty: 0 });
  const [statusData, setStatusData] = useState<any[]>([]);
  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [dailyTrend, setDailyTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      // Counts
      const [bRes, qRes] = await Promise.all([
        supabase.from("bookings").select("*", { count: "exact", head: true }),
        supabase.from("queues").select("*", { count: "exact", head: true }),
      ]);

      const { data: studentRoles } = await supabase.from("user_roles").select("id", { count: "exact", head: false }).eq("role", "student");
      const { data: facultyRoles } = await supabase.from("user_roles").select("id", { count: "exact", head: false }).eq("role", "admin_faculty");

      setStats({
        totalBookings: bRes.count || 0,
        totalQueues: qRes.count || 0,
        totalStudents: studentRoles?.length || 0,
        totalFaculty: facultyRoles?.length || 0,
      });

      // All bookings for charts
      const { data: allBookings } = await supabase.from("bookings").select("status, slot_time, slot_date, created_at");
      if (allBookings) {
        // Status breakdown
        const statusMap: Record<string, number> = {};
        const hourMap: Record<string, number> = {};
        const dayMap: Record<string, number> = {};

        allBookings.forEach(b => {
          statusMap[b.status] = (statusMap[b.status] || 0) + 1;
          const hour = b.slot_time?.slice(0, 2);
          if (hour) hourMap[hour] = (hourMap[hour] || 0) + 1;
          const day = b.slot_date;
          if (day) dayMap[day] = (dayMap[day] || 0) + 1;
        });

        setStatusData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));
        setHourlyData(
          Object.entries(hourMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([hour, count]) => ({ hour: `${hour}:00`, count }))
        );
        setDailyTrend(
          Object.entries(dayMap)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-14) // Last 14 days
            .map(([date, count]) => ({ date: date.slice(5), count }))
        );
      }
      setLoading(false);
    };
    fetchAll();
  }, []);

  const summaryCards = [
    { label: "Total Bookings", value: stats.totalBookings, icon: <BarChart3 className="h-6 w-6" />, color: "text-primary", bg: "bg-primary/10" },
    { label: "Total Queues", value: stats.totalQueues, icon: <Clock className="h-6 w-6" />, color: "text-info", bg: "bg-info/10" },
    { label: "Students", value: stats.totalStudents, icon: <Users className="h-6 w-6" />, color: "text-success", bg: "bg-success/10" },
    { label: "Faculty", value: stats.totalFaculty, icon: <TrendingUp className="h-6 w-6" />, color: "text-warning", bg: "bg-warning/10" },
  ];

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  const completionRate = stats.totalBookings > 0
    ? ((statusData.find(d => d.name === "completed")?.value || 0) / stats.totalBookings * 100).toFixed(1)
    : "0";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
        <p className="text-muted-foreground">System-wide analytics and reports</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaryCards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="rounded-xl bg-card p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-muted-foreground">{c.label}</p><p className="mt-1 text-2xl font-bold text-foreground">{c.value}</p></div>
              <div className={`rounded-xl p-3 ${c.bg} ${c.color}`}>{c.icon}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Completion rate banner */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
        className="rounded-xl bg-primary/5 border border-primary/20 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3"><TrendingUp className="h-6 w-6 text-primary" /></div>
          <div>
            <p className="text-sm text-muted-foreground">Overall Completion Rate</p>
            <p className="text-3xl font-bold text-primary">{completionRate}%</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daily Trend */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="rounded-xl bg-card p-5 shadow-card">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Booking Trend (Last 14 days)</h2>
          {dailyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: "hsl(var(--primary))" }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>
          )}
        </motion.div>

        {/* Peak Hours */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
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
            <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>
          )}
        </motion.div>

        {/* Status Breakdown */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          className="rounded-xl bg-card p-5 shadow-card lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Booking Status Breakdown</h2>
          {statusData.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-8">
              <ResponsiveContainer width={280} height={250}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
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
            <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>
          )}
        </motion.div>
      </div>
    </div>
  );
}
