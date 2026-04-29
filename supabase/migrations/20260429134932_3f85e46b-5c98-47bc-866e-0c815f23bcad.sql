-- Add department column to queues for multi-department queue system
ALTER TABLE public.queues ADD COLUMN IF NOT EXISTS department TEXT;

-- Allow authenticated users to view faculty profiles (needed for special appointment + booking dropdowns)
CREATE POLICY "Authenticated can view faculty profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = profiles.user_id
      AND user_roles.role = 'admin_faculty'
  )
);

-- Allow authenticated users to see who has the faculty role (so dropdowns work)
CREATE POLICY "Authenticated can view faculty role rows"
ON public.user_roles
FOR SELECT
TO authenticated
USING (role = 'admin_faculty');

-- Allow super admin to view all activity logs already exists; allow admin_faculty + super_admin to view profile of all admin/super for admin pages
-- (already covered)
