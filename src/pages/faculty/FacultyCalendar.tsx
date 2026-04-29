import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarClock, MapPin, Users } from "lucide-react";

export default function FacultyCalendar() {
  const { user } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [queues, setQueues] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data: q } = await supabase.from("queues").select("*").eq("faculty_id", user.id).order("date");
      setQueues(q || []);

      const qIds = (q || []).map(x => x.id);
      if (qIds.length > 0) {
        const { data: b } = await supabase.from("bookings").select("*, queues(title)").in("queue_id", qIds).order("slot_time");
        setBookings(b || []);
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  const selectedDateStr = date ? format(date, "yyyy-MM-dd") : "";
  const dayQueues = queues.filter(q => q.date === selectedDateStr);
  const dayBookings = bookings.filter(b => b.slot_date === selectedDateStr);

  const queueDates = new Set(queues.map(q => q.date));

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Calendar</h1><p className="text-muted-foreground">Your daily schedule at a glance</p></div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl bg-card p-4 shadow-card">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            className={cn("p-3 pointer-events-auto")}
            modifiers={{ hasQueue: (d) => queueDates.has(format(d, "yyyy-MM-dd")) }}
            modifiersStyles={{ hasQueue: { fontWeight: 700, color: "hsl(var(--primary))" } }}
          />
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">
            {date ? format(date, "EEEE, MMMM d, yyyy") : "Select a date"}
          </h2>

          {dayQueues.length === 0 ? (
            <div className="rounded-xl bg-card p-8 text-center shadow-card">
              <p className="text-muted-foreground">No queues scheduled for this day</p>
            </div>
          ) : (
            dayQueues.map((q, i) => {
              const qBookings = dayBookings.filter(b => b.queue_id === q.id);
              return (
                <motion.div key={q.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                  className="rounded-xl bg-card p-5 shadow-card">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-foreground">{q.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />{q.start_time?.slice(0,5)} - {q.end_time?.slice(0,5)}</span>
                        {q.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{q.location}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                      <Users className="h-3.5 w-3.5" /> {qBookings.length}
                    </div>
                  </div>
                  {qBookings.length > 0 && (
                    <div className="space-y-1.5">
                      {qBookings.map(b => (
                        <div key={b.id} className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2 text-sm">
                          <span className="text-foreground">{b.slot_time?.slice(0,5)} — {b.token_number || `#${b.position}`}</span>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            b.status === "completed" ? "bg-success/10 text-success" :
                            b.status === "in_progress" ? "bg-info/10 text-info animate-pulse-soft" :
                            b.status === "waiting" ? "bg-warning/10 text-warning" :
                            "bg-muted text-muted-foreground"
                          }`}>{b.status}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
