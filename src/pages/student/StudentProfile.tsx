import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { PRESET_AVATARS, getInitial } from "@/lib/avatars";
import { DEPARTMENTS } from "@/lib/departments";
import { Check } from "lucide-react";

export default function StudentProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("user_id", user.id).single()
      .then(({ data }) => { setProfile(data); setLoading(false); });
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: profile.full_name,
      course: profile.course,
      year: profile.year,
      department: profile.department,
      roll_no: profile.roll_no,
      contact: profile.contact,
      avatar_url: profile.avatar_url,
    }).eq("user_id", user.id);
    if (error) toast.error(error.message);
    else toast.success("Profile updated! ✅");
    setSaving(false);
  };

  if (loading)
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );

  const currentAvatar = profile?.avatar_url && PRESET_AVATARS.includes(profile.avatar_url)
    ? profile.avatar_url
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Profile & Settings</h1>
        <p className="text-muted-foreground">Personalize your student profile</p>
      </div>

      {/* Avatar preview header */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-xl bg-card p-6 shadow-card flex items-center gap-4">
        <div className="h-20 w-20 rounded-full gradient-primary flex items-center justify-center text-4xl text-primary-foreground shadow-elevated">
          {currentAvatar ?? getInitial(profile?.full_name, profile?.email)}
        </div>
        <div>
          <p className="text-lg font-semibold text-foreground">{profile?.full_name || "Unnamed Student"}</p>
          <p className="text-sm text-muted-foreground">{profile?.email}</p>
          {profile?.department && (
            <span className="mt-1.5 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {profile.department}
            </span>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Avatar picker */}
        <div className="rounded-xl bg-card p-6 shadow-card">
          <h3 className="mb-1 text-lg font-semibold text-foreground">Choose your avatar</h3>
          <p className="mb-4 text-sm text-muted-foreground">Pick a preset — no photo upload needed</p>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
            {PRESET_AVATARS.map((a) => {
              const selected = profile?.avatar_url === a;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => setProfile({ ...profile, avatar_url: a })}
                  className={`relative aspect-square rounded-lg text-2xl flex items-center justify-center transition-all ${
                    selected
                      ? "bg-primary/10 ring-2 ring-primary"
                      : "bg-secondary hover:bg-secondary/70"
                  }`}
                >
                  {a}
                  {selected && (
                    <span className="absolute -top-1 -right-1 rounded-full bg-primary p-0.5 text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {profile?.avatar_url && (
            <button
              type="button"
              onClick={() => setProfile({ ...profile, avatar_url: null })}
              className="mt-3 text-xs text-muted-foreground hover:text-destructive"
            >
              Clear avatar
            </button>
          )}
        </div>

        {/* Profile form */}
        <form onSubmit={handleSave} className="rounded-xl bg-card p-6 shadow-card space-y-4">
          <h3 className="text-lg font-semibold text-foreground">Personal details</h3>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Full Name</label>
            <input
              type="text"
              value={profile?.full_name || ""}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
            <input
              type="email"
              value={profile?.email || ""}
              disabled
              className="w-full rounded-lg border border-input bg-muted px-4 py-3 text-muted-foreground"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Course</label>
              <input
                type="text"
                value={profile?.course || ""}
                onChange={(e) => setProfile({ ...profile, course: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Year</label>
              <select
                value={profile?.year || ""}
                onChange={(e) => setProfile({ ...profile, year: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">—</option>
                {["1st", "2nd", "3rd", "4th", "5th"].map(y => <option key={y} value={y}>{y} Year</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Department</label>
            <select
              value={profile?.department || ""}
              onChange={(e) => setProfile({ ...profile, department: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select department</option>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Roll No</label>
              <input
                type="text"
                value={profile?.roll_no || ""}
                onChange={(e) => setProfile({ ...profile, roll_no: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Contact</label>
              <input
                type="tel"
                value={profile?.contact || ""}
                onChange={(e) => setProfile({ ...profile, contact: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg gradient-primary px-4 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
