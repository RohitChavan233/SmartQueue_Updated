import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Ticket, Star } from "lucide-react";
import { Link } from "react-router-dom";

export default function BookingHistory() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [feedbackSet, setFeedbackSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase.from("bookings").select("*, queues(*)").eq("student_id", user.id).in("status", ["completed", "cancelled", "no_show"]).order("created_at", { ascending: false });
      setBookings(data || []);
      const { data: fb } = await supabase.from("feedback_ratings").select("booking_id").eq("student_id", user.id);
      setFeedbackSet(new Set((fb || []).map(f => f.booking_id)));
      setLoading(false);
    };
    fetch();
  }, [user]);

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Booking History</h1><p className="text-muted-foreground">Your past queue bookings</p></div>
      {bookings.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card"><p className="text-muted-foreground">No booking history yet.</p></div>
      ) : (
        <div className="rounded-xl bg-card shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Token</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Queue</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Time</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">Feedback</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      {b.token_number ? (
                        <span className="flex items-center gap-1 text-primary font-bold"><Ticket className="h-3.5 w-3.5" />{b.token_number}</span>
                      ) : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{b.queues?.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.slot_date}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.slot_time?.slice(0, 5)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        b.status === "completed" ? "bg-success/10 text-success" :
                        b.status === "cancelled" ? "bg-muted text-muted-foreground" :
                        "bg-destructive/10 text-destructive"
                      }`}>{b.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      {b.status === "completed" && !feedbackSet.has(b.id) ? (
                        <Link to="/student/feedback" className="flex items-center gap-1 text-xs font-medium text-warning hover:underline">
                          <Star className="h-3.5 w-3.5" /> Rate
                        </Link>
                      ) : b.status === "completed" ? (
                        <span className="text-xs text-success">✓ Done</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
