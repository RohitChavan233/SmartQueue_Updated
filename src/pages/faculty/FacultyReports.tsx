import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { BarChart3, Users, TrendingUp, Clock, Star } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))"];

export default function FacultyReports() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalBookings: 0, completed: 0, noShows: 0, avgRating: 0 });
  const [statusData, setStatusData] = useState<any[]>([]);
  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [dailyTrend, setDailyTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchAll = async () => {
      const { data: myQueues } = await supabase.from("queues").select("id").eq("faculty_id", user.id);
      const qIds = myQueues?.map(q => q.id) || [];
      if (qIds.length === 0) { setLoading(false); return; }

      const { data: allBookings } = await supabase.from("bookings").select("status, slot_time, slot_date").in("queue_id", qIds);
      const { data: ratings } = await supabase.from("feedback_ratings").select("rating").eq("faculty_id", user.id);

      const avgRating = ratings && ratings.length > 0
        ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length
        : 0;

      if (allBookings) {
        const statusMap: Record<string, number> = {};
        const hourMap: Record<string, number> = {};
        const dayMap: Record<string, number> = {};
        let completed = 0, noShows = 0;

        allBookings.forEach(b => {
          statusMap[b.status] = (statusMap[b.status] || 0) + 1;
          if (b.status === "completed") completed++;
          if (b.status === "no_show") noShows++;
          const hour = b.slot_time?.slice(0, 2);
          if (hour) hourMap[hour] = (hourMap[hour] || 0) + 1;
          if (b.slot_date) dayMap[b.slot_date] = (dayMap[b.slot_date] || 0) + 1;
        });

        setStats({ totalBookings: allBookings.length, completed, noShows, avgRating });
        setStatusData(Object.entries(statusMap).map(([name, value]) => ({ name, value })));
        setHourlyData(Object.entries(hourMap).sort(([a], [b]) => a.localeCompare(b)).map(([hour, count]) => ({ hour: `${hour}:00`, count })));
        setDailyTrend(Object.entries(dayMap).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, count]) => ({ date: date.slice(5), count })));
      }
      setLoading(false);
    };
    fetchAll();
  }, [user]);

  const completionRate = stats.totalBookings > 0 ? ((stats.completed / stats.totalBookings) * 100).toFixed(1) : "0";

  const summaryCards = [
    { label: "Total Bookings", value: stats.totalBookings, icon: <BarChart3 className="h-6 w-6" />, color: "text-primary", bg: "bg-primary/10" },
    { label: "Completed", value: stats.completed, icon: <TrendingUp className="h-6 w-6" />, color: "text-success", bg: "bg-success/10" },
    { label: "No Shows", value: stats.noShows, icon: <Users className="h-6 w-6" />, color: "text-destructive", bg: "bg-destructive/10" },
    { label: "Avg Rating", value: stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} ⭐` : "N/A", icon: <Star className="h-6 w-6" />, color: "text-warning", bg: "bg-warning/10" },
  ];

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Reports & Analytics</h1><p className="text-muted-foreground">Your queue performance and trends</p></div>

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

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
        className="rounded-xl bg-primary/5 border border-primary/20 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3"><TrendingUp className="h-6 w-6 text-primary" /></div>
          <div>
            <p className="text-sm text-muted-foreground">Completion Rate</p>
            <p className="text-3xl font-bold text-primary">{completionRate}%</p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
          ) : <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>}
        </motion.div>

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
          ) : <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>}
        </motion.div>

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
          ) : <p className="text-sm text-muted-foreground text-center py-8">No data yet</p>}
        </motion.div>
      </div>
    </div>
  );
}
