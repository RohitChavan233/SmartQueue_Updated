import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Plus, Trash2, Pause, Play } from "lucide-react";
import { DEPARTMENTS } from "@/lib/departments";
import { logActivity } from "@/lib/activityLog";

export default function ManageQueues() {
  const { user } = useAuth();
  const [queues, setQueues] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", department: "", location: "", date: "", start_time: "", end_time: "", slot_duration_minutes: 15, max_students_per_slot: 1 });
  const [submitting, setSubmitting] = useState(false);

  const fetchQueues = async () => {
    if (!user) return;
    const { data } = await supabase.from("queues").select("*").eq("faculty_id", user.id).order("date", { ascending: false });
    setQueues(data || []);
  };

  useEffect(() => { fetchQueues(); }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { data: created, error } = await supabase.from("queues").insert({
      ...form, faculty_id: user.id, start_time: form.start_time + ":00", end_time: form.end_time + ":00",
    }).select().single();
    if (error) toast.error(error.message);
    else {
      toast.success("Queue created! 🎉");
      await logActivity({
        userId: user.id,
        action: "queue_created",
        entityType: "queue",
        entityId: created?.id,
        details: `Created queue "${form.title}" for ${form.department || "—"} on ${form.date}`,
      });
      setShowForm(false);
      setForm({ title: "", description: "", department: "", location: "", date: "", start_time: "", end_time: "", slot_duration_minutes: 15, max_students_per_slot: 1 });
      fetchQueues();
    }
    setSubmitting(false);
  };

  const toggleStatus = async (id: string, current: string) => {
    const next = current === "active" ? "paused" : "active";
    await supabase.from("queues").update({ status: next }).eq("id", id);
    fetchQueues();
  };

  const deleteQueue = async (id: string) => {
    await supabase.from("queues").delete().eq("id", id);
    toast.success("Queue deleted");
    fetchQueues();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-foreground">Manage Queues</h1><p className="text-muted-foreground">Create and manage your queue slots</p></div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 rounded-lg gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" />{showForm ? "Cancel" : "New Queue"}
        </button>
      </div>

      {showForm && (
        <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleCreate} className="rounded-xl bg-card p-6 shadow-card space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div><label className="mb-1.5 block text-sm font-medium text-foreground">Title</label><input type="text" value={form.title} onChange={e => setForm({...form, title: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
            <div><label className="mb-1.5 block text-sm font-medium text-foreground">Department</label>
              <select value={form.department} onChange={e => setForm({...form, department: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required>
                <option value="">Select department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-medium text-foreground">Location</label><input type="text" value={form.location} onChange={e => setForm({...form, location: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" /></div>
            <div className="md:col-span-2"><label className="mb-1.5 block text-sm font-medium text-foreground">Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" rows={2} /></div>
            <div><label className="mb-1.5 block text-sm font-medium text-foreground">Date</label><input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="mb-1.5 block text-sm font-medium text-foreground">Start</label><input type="time" value={form.start_time} onChange={e => setForm({...form, start_time: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
              <div><label className="mb-1.5 block text-sm font-medium text-foreground">End</label><input type="time" value={form.end_time} onChange={e => setForm({...form, end_time: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
            </div>
            <div><label className="mb-1.5 block text-sm font-medium text-foreground">Slot Duration (min)</label><input type="number" value={form.slot_duration_minutes} onChange={e => setForm({...form, slot_duration_minutes: parseInt(e.target.value)})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" min={5} /></div>
            <div><label className="mb-1.5 block text-sm font-medium text-foreground">Max per Slot</label><input type="number" value={form.max_students_per_slot} onChange={e => setForm({...form, max_students_per_slot: parseInt(e.target.value)})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" min={1} /></div>
          </div>
          <button type="submit" disabled={submitting} className="rounded-lg gradient-primary px-6 py-2.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">{submitting ? "Creating..." : "Create Queue"}</button>
        </motion.form>
      )}

      <div className="space-y-3">
        {queues.map((q) => (
          <div key={q.id} className="rounded-xl bg-card p-5 shadow-card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-foreground">{q.title}</h3>
              <p className="text-sm text-muted-foreground">{q.date} • {q.start_time?.slice(0,5)}-{q.end_time?.slice(0,5)} • {q.location}</p>
              {q.department && <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{q.department}</span>}
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${q.status === "active" ? "bg-success/10 text-success" : q.status === "paused" ? "bg-warning/10 text-warning" : "bg-muted text-muted-foreground"}`}>{q.status}</span>
              <button onClick={() => toggleStatus(q.id, q.status)} className="rounded-lg p-2 text-muted-foreground hover:bg-secondary">{q.status === "active" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
              <button onClick={() => deleteQueue(q.id)} className="rounded-lg p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
