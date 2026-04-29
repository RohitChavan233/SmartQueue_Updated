import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function AdminComplaints() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const { data } = await supabase.from("complaints").select("*").order("created_at", { ascending: false });
    const userIds = [...new Set((data || []).flatMap(c => [c.student_id, c.faculty_id]))];
    let profileMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      profiles?.forEach(p => { profileMap[p.user_id] = p.full_name || "Unknown"; });
    }
    setComplaints((data || []).map(c => ({ ...c, student_name: profileMap[c.student_id], faculty_name: profileMap[c.faculty_id] })));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const updateStatus = async (id: string, status: string) => {
    await supabase.from("complaints").update({ status }).eq("id", id);
    toast.success(`Complaint marked as ${status}`);
    fetchData();
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Complaints</h1><p className="text-muted-foreground">Review and manage student complaints</p></div>
      {complaints.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card"><p className="text-muted-foreground">No complaints filed</p></div>
      ) : (
        <div className="space-y-3">
          {complaints.map(c => (
            <div key={c.id} className="rounded-xl bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-foreground">{c.subject}</p>
                  <p className="text-sm text-muted-foreground mt-1">{c.description}</p>
                  <p className="text-xs text-muted-foreground mt-2">By: {c.student_name} → Against: {c.faculty_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    c.status === "resolved" ? "bg-success/10 text-success" : c.status === "dismissed" ? "bg-muted text-muted-foreground" : c.status === "under_review" ? "bg-info/10 text-info" : "bg-warning/10 text-warning"
                  }`}>{c.status}</span>
                  {c.status === "open" && <button onClick={() => updateStatus(c.id, "under_review")} className="rounded-lg bg-info/10 px-3 py-1.5 text-xs font-medium text-info">Review</button>}
                  {(c.status === "open" || c.status === "under_review") && <>
                    <button onClick={() => updateStatus(c.id, "resolved")} className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-medium text-success">Resolve</button>
                    <button onClick={() => updateStatus(c.id, "dismissed")} className="rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">Dismiss</button>
                  </>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
