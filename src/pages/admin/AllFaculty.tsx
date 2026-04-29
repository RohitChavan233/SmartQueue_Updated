import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

export default function AllFaculty() {
  const [faculty, setFaculty] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");

  const fetchFaculty = async () => {
    setLoading(true);
    const { data, error } = await supabase.functions.invoke("admin-management", {
      body: { action: "list_faculty" },
    });
    if (error) {
      toast.error("Failed to load faculty accounts");
      setFaculty([]);
    } else {
      setFaculty(data?.faculty || []);
    }
    setLoading(false);
  };

  useEffect(() => { fetchFaculty(); }, []);

  const departments = useMemo(() => {
    const set = new Set(faculty.map((f) => f.department).filter(Boolean));
    return Array.from(set).sort();
  }, [faculty]);

  const filtered = useMemo(() => {
    let list = faculty;
    if (deptFilter !== "all") list = list.filter((f) => f.department === deptFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((f) =>
        (f.full_name || "").toLowerCase().includes(q) ||
        (f.email || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [faculty, search, deptFilter]);

  const handleDelete = async (facultyUserId: string, facultyName?: string) => {
    const confirmed = window.confirm(`Delete faculty account${facultyName ? ` for ${facultyName}` : ""}? This cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(facultyUserId);
    const { data, error } = await supabase.functions.invoke("admin-management", {
      body: { action: "delete_faculty", user_id: facultyUserId },
    });
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Failed to delete faculty account");
    } else {
      toast.success("Faculty account deleted");
      setFaculty((c) => c.filter((item) => item.user_id !== facultyUserId));
    }
    setDeletingId(null);
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">All Faculty</h1>
        <p className="text-muted-foreground">View and manage faculty accounts</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by name or email…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card">
          <p className="text-muted-foreground">{faculty.length === 0 ? "No faculty accounts created yet" : "No results match your search"}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl bg-card shadow-card">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-border bg-secondary/50">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Department</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr></thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.user_id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium text-foreground">{f.full_name || "-"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{f.email || "-"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{f.department || "-"}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(f.user_id, f.full_name)} disabled={deletingId === f.user_id} className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive transition-all hover:bg-destructive/10 disabled:opacity-50">
                      {deletingId === f.user_id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}