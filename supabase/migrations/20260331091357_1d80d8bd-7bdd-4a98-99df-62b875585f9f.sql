
-- Feedback/ratings table
CREATE TABLE public.feedback_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL,
  student_id UUID NOT NULL,
  faculty_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can create feedback" ON public.feedback_ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Students can view own feedback" ON public.feedback_ratings FOR SELECT USING (auth.uid() = student_id);
CREATE POLICY "Faculty can view their feedback" ON public.feedback_ratings FOR SELECT USING (auth.uid() = faculty_id);
CREATE POLICY "Super admin can view all feedback" ON public.feedback_ratings FOR SELECT USING (has_role(auth.uid(), 'super_admin'));

-- Add priority_category and token_number to bookings
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS priority_category TEXT DEFAULT 'normal';
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS token_number TEXT;

-- Activity logs table
CREATE TABLE public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  entity_type TEXT,
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super admin can view all logs" ON public.activity_logs FOR SELECT USING (has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Faculty can view own logs" ON public.activity_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Authenticated can insert logs" ON public.activity_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Announcements table
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id UUID NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Faculty can manage own announcements" ON public.announcements FOR ALL USING (auth.uid() = faculty_id);
CREATE POLICY "Authenticated can view active announcements" ON public.announcements FOR SELECT TO authenticated USING (active = true);

-- Enable realtime for announcements
ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.feedback_ratings;
