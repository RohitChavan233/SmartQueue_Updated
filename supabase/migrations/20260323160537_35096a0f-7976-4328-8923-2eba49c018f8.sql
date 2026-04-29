
-- Fix notifications insert policy - only allow inserting notifications for self or via functions
DROP POLICY "System can insert notifications" ON public.notifications;
CREATE POLICY "Users can receive notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'admin_faculty'));
