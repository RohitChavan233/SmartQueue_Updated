import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Star } from "lucide-react";

export default function StudentFeedback() {
  const { user } = useAuth();
  const [completedBookings, setCompleted] = useState<any[]>([]);
  const [existingFeedback, setExisting] = useState<Set<string>>(new Set());
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [feedbackText, setFeedbackText] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data: bookings } = await supabase.from("bookings").select("*, queues(title, faculty_id)").eq("student_id", user.id).eq("status", "completed").order("updated_at", { ascending: false }).limit(20);
      setCompleted(bookings || []);

      const { data: fb } = await supabase.from("feedback_ratings").select("booking_id").eq("student_id", user.id);
      setExisting(new Set((fb || []).map(f => f.booking_id)));
      setLoading(false);
    };
    fetch();
  }, [user]);

  const handleSubmit = async (booking: any) => {
    if (!user) return;
    const rating = ratings[booking.id];
    if (!rating) { toast.error("Please select a rating"); return; }
    setSubmitting(booking.id);
    const { error } = await supabase.from("feedback_ratings").insert({
      booking_id: booking.id,
      student_id: user.id,
      faculty_id: booking.queues?.faculty_id,
      rating,
      feedback: feedbackText[booking.id] || null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Feedback submitted! ⭐");
      setExisting(prev => new Set([...prev, booking.id]));
    }
    setSubmitting(null);
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  const pending = completedBookings.filter(b => !existingFeedback.has(b.id));

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Feedback & Ratings</h1><p className="text-muted-foreground">Rate your completed appointments</p></div>

      {pending.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card">
          <Star className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground">No pending feedback. All caught up! 🎉</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map((b, i) => (
            <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="rounded-xl bg-card p-5 shadow-card">
              <h3 className="font-semibold text-foreground">{b.queues?.title}</h3>
              <p className="text-sm text-muted-foreground">{b.slot_date} at {b.slot_time?.slice(0,5)}</p>

              <div className="mt-3 flex items-center gap-1">
                {[1,2,3,4,5].map(star => (
                  <button key={star} onClick={() => setRatings(p => ({...p, [b.id]: star}))}
                    className={`transition-all ${(ratings[b.id] || 0) >= star ? "text-warning scale-110" : "text-muted-foreground/30 hover:text-warning/50"}`}>
                    <Star className="h-7 w-7" fill={(ratings[b.id] || 0) >= star ? "currentColor" : "none"} />
                  </button>
                ))}
                {ratings[b.id] && <span className="ml-2 text-sm font-medium text-foreground">{ratings[b.id]}/5</span>}
              </div>

              <textarea
                value={feedbackText[b.id] || ""}
                onChange={e => setFeedbackText(p => ({...p, [b.id]: e.target.value}))}
                placeholder="Optional feedback..."
                className="mt-3 w-full rounded-lg border border-input bg-card px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                rows={2}
              />

              <button onClick={() => handleSubmit(b)} disabled={submitting === b.id}
                className="mt-3 rounded-lg gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                {submitting === b.id ? "Submitting..." : "Submit Feedback"}
              </button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
