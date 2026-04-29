import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Megaphone, Plus, Trash2 } from "lucide-react";

export default function FacultyAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetch = async () => {
    if (!user) return;
    const { data } = await supabase.from("announcements").select("*").eq("faculty_id", user.id).order("created_at", { ascending: false });
    setAnnouncements(data || []);
  };

  useEffect(() => { fetch(); }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { error } = await supabase.from("announcements").insert({ faculty_id: user.id, title, message });
    if (error) toast.error(error.message);
    else { toast.success("Announcement posted! 📢"); setTitle(""); setMessage(""); setShowForm(false); fetch(); }
    setSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    await supabase.from("announcements").delete().eq("id", id);
    toast.success("Deleted"); fetch();
  };

  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from("announcements").update({ active: !active }).eq("id", id);
    fetch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-foreground">Announcements</h1><p className="text-muted-foreground">Broadcast messages to students</p></div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 rounded-lg gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
          <Plus className="h-4 w-4" />{showForm ? "Cancel" : "New"}
        </button>
      </div>

      {showForm && (
        <motion.form initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} onSubmit={handleCreate} className="rounded-xl bg-card p-6 shadow-card space-y-4">
          <div><label className="mb-1.5 block text-sm font-medium text-foreground">Title</label><input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
          <div><label className="mb-1.5 block text-sm font-medium text-foreground">Message</label><textarea value={message} onChange={e => setMessage(e.target.value)} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" rows={3} required /></div>
          <button type="submit" disabled={submitting} className="rounded-lg gradient-primary px-6 py-2.5 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">{submitting ? "Posting..." : "Post Announcement"}</button>
        </motion.form>
      )}

      <div className="space-y-3">
        {announcements.length === 0 && <div className="rounded-xl bg-card p-12 text-center shadow-card"><Megaphone className="mx-auto h-8 w-8 text-muted-foreground mb-2" /><p className="text-muted-foreground">No announcements yet</p></div>}
        {announcements.map((a, i) => (
          <motion.div key={a.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-xl bg-card p-5 shadow-card flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-foreground">{a.title}</h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${a.active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{a.active ? "Active" : "Inactive"}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{a.message}</p>
              <p className="mt-2 text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => toggleActive(a.id, a.active)} className="rounded-lg px-3 py-1.5 text-xs font-medium border border-border text-muted-foreground hover:bg-secondary">{a.active ? "Deactivate" : "Activate"}</button>
              <button onClick={() => handleDelete(a.id)} className="rounded-lg p-2 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
