import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function StudentComplaints() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [faculty, setFaculty] = useState<any[]>([]);
  const [form, setForm] = useState({ faculty_id: "", subject: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [user]);

  const fetchData = async () => {
    if (!user) return;
    const { data: queues } = await supabase.from("queues").select("faculty_id");
    const facultyIds = [...new Set((queues || []).map((q) => q.faculty_id))];
    if (facultyIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", facultyIds);
      setFaculty((profiles || []).map((p) => ({ id: p.user_id, name: p.full_name })));
    }

    const { data } = await supabase.from("complaints").select("*").eq("student_id", user.id).order("created_at", { ascending: false });
    setComplaints(data || []);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { error } = await supabase.from("complaints").insert({
      student_id: user.id, faculty_id: form.faculty_id, subject: form.subject, description: form.description,
    });
    if (error) toast.error(error.message);
    else { toast.success("Complaint submitted"); setForm({ faculty_id: "", subject: "", description: "" }); fetchData(); }
    setSubmitting(false);
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Complaints</h1>
        <p className="text-muted-foreground">Raise a complaint against faculty</p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-card p-6 shadow-card">
          <h3 className="mb-4 text-lg font-semibold text-foreground">New Complaint</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <select value={form.faculty_id} onChange={(e) => setForm({ ...form, faculty_id: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required>
              <option value="">Select faculty</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Subject" required />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Describe your complaint..." rows={4} required />
            <button type="submit" disabled={submitting}
              className="w-full rounded-lg gradient-primary px-4 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {submitting ? "Submitting..." : "Submit Complaint"}
            </button>
          </form>
        </div>
        <div className="rounded-xl bg-card p-6 shadow-card">
          <h3 className="mb-4 text-lg font-semibold text-foreground">My Complaints</h3>
          {complaints.length === 0 ? <p className="text-muted-foreground text-center py-8">No complaints filed.</p> : (
            <div className="space-y-3">
              {complaints.map((c) => (
                <div key={c.id} className="rounded-lg bg-secondary/50 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-foreground">{c.subject}</p>
                      <p className="text-sm text-muted-foreground mt-1">{c.description}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      c.status === "resolved" ? "bg-success/10 text-success" :
                      c.status === "dismissed" ? "bg-muted text-muted-foreground" :
                      c.status === "under_review" ? "bg-info/10 text-info" :
                      "bg-warning/10 text-warning"
                    }`}>{c.status}</span>
                  </div>
                  {c.admin_notes && <p className="mt-2 text-sm text-muted-foreground italic">Admin: {c.admin_notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
