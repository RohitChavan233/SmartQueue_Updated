import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { DEPARTMENTS } from "@/lib/departments";

export default function CreateFaculty() {
  const [form, setForm] = useState({ email: "", password: "", full_name: "", department: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-management", {
        body: { action: "create_faculty", ...form },
      });
      if (error) {
        // Parse the error context for the actual message
        const msg = typeof error === "object" && error?.context?.body
          ? JSON.parse(new TextDecoder().decode(error.context.body))?.error
          : error?.message;
        toast.error(msg || "Failed to create faculty");
      } else if (data?.error) {
        toast.error(data.error);
      } else {
        toast.success("Faculty account created! 🎉");
        const { data: { user: caller } } = await supabase.auth.getUser();
        if (caller) {
          const { logActivity } = await import("@/lib/activityLog");
          await logActivity({
            userId: caller.id,
            action: "faculty_created",
            entityType: "user",
            entityId: data?.user?.id,
            details: `Created faculty ${form.full_name} (${form.email}) — ${form.department}`,
          });
        }
        setForm({ email: "", password: "", full_name: "", department: "" });
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to create faculty");
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Create Faculty Account</h1><p className="text-muted-foreground">Create admin faculty accounts</p></div>
      <form onSubmit={handleSubmit} className="max-w-lg rounded-xl bg-card p-6 shadow-card space-y-4">
        <div><label className="mb-1.5 block text-sm font-medium text-foreground">Full Name</label>
          <input type="text" value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
        <div><label className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
          <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required /></div>
        <div><label className="mb-1.5 block text-sm font-medium text-foreground">Password</label>
          <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required minLength={6} /></div>
        <div><label className="mb-1.5 block text-sm font-medium text-foreground">Department</label>
          <select value={form.department} onChange={e => setForm({...form, department: e.target.value})} className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" required>
            <option value="">Select department</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select></div>
        <button type="submit" disabled={submitting} className="w-full rounded-lg gradient-primary px-4 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {submitting ? "Creating..." : "Create Faculty Account"}
        </button>
      </form>
    </div>
  );
}
