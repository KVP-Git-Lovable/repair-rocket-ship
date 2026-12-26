
-- Users must not be able to grant themselves a role
CREATE FUNCTION public.guard_profile_role() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.role_id IS NOT NULL THEN RAISE EXCEPTION 'Only an admin can assign roles'; END IF;
    ELSIF NEW.role_id IS DISTINCT FROM OLD.role_id OR NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Only an admin can change role or status';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER guard_profile_role BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

ALTER TABLE public.profiles ADD COLUMN profile_photo_url text, ADD COLUMN face_baseline_url text;

CREATE FUNCTION public.can_manage_hr(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id, 'admin') OR public.has_role(_user_id, 'manager') OR EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.role_permissions rp ON rp.role_id = p.role_id
    WHERE p.id = _user_id AND rp.module_key LIKE 'employee%' AND rp.can_edit
  )
$$;

CREATE TABLE public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  position text NOT NULL,
  department text NOT NULL,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  manager_id uuid CONSTRAINT employees_manager_id_fkey REFERENCES public.employees(id) ON DELETE SET NULL,
  join_date date NOT NULL,
  status text NOT NULL DEFAULT 'active',
  gender text, date_of_birth date, blood_group text,
  current_address text, permanent_address text,
  emergency_contact_name text, emergency_contact_phone text, emergency_contact_relation text,
  aadhar_number text, pan_number text,
  education_level text, experience_years numeric, previous_experience text, aspiration text,
  photo_url text, face_baseline_url text,
  onboarding_status text, onboarding_approved_at timestamptz, onboarding_approved_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Employee records that belong to the signed-in user (by link or confirmed sign-in email)
CREATE FUNCTION public.my_employee_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id FROM public.employees e
  WHERE e.user_id = auth.uid()
     OR lower(e.email) = (SELECT lower(u.email) FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL)
$$;

CREATE TABLE public.employee_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  file_name text NOT NULL, file_url text NOT NULL, file_type text, description text, uploaded_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.employee_performance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  rating integer NOT NULL, review_date date NOT NULL DEFAULT current_date, review_period text, review_text text,
  reviewer_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.employee_transfer_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  from_store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  to_store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  from_department text, to_department text, from_position text, to_position text,
  effective_date date NOT NULL DEFAULT current_date, reason text, notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.employee_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  rating integer NOT NULL, feedback_type text NOT NULL DEFAULT 'general', feedback_text text,
  feedback_date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.employee_offboarding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  resignation_date date NOT NULL, last_working_date date, reason text NOT NULL,
  status text NOT NULL DEFAULT 'initiated',
  exit_interview_date date, exit_interview_done boolean DEFAULT false, exit_interview_notes text,
  handover_status text DEFAULT 'pending', handover_to text, knowledge_transfer_done boolean DEFAULT false,
  assets_returned boolean DEFAULT false, id_card_returned boolean DEFAULT false, it_access_revoked boolean DEFAULT false,
  final_settlement_amount numeric, final_settlement_status text DEFAULT 'pending',
  rehire_eligible boolean DEFAULT true, rehire_notes text, processed_by text, notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.job_requisitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, position text NOT NULL, department text NOT NULL,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  number_of_openings integer NOT NULL DEFAULT 1, priority text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'open', description text, requirements text,
  salary_range_min numeric, salary_range_max numeric, target_join_date date,
  requested_by text, approved_by text, approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.requisition_store_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid NOT NULL REFERENCES public.job_requisitions(id) ON DELETE CASCADE,
  store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
  positions_count integer NOT NULL DEFAULT 1, filled_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requisition_id, store_id)
);
CREATE TABLE public.candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requisition_id uuid REFERENCES public.job_requisitions(id) ON DELETE SET NULL,
  name text NOT NULL, email text, phone text, resume_url text, source text,
  status text NOT NULL DEFAULT 'applied', current_company text, current_designation text,
  expected_salary numeric, experience_years numeric, notice_period_days integer, notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.candidate_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  document_type text NOT NULL, document_name text, file_name text NOT NULL, file_url text NOT NULL,
  verified boolean DEFAULT false, verified_at timestamptz, verified_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.interview_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  round_number integer NOT NULL DEFAULT 1, round_type text NOT NULL DEFAULT 'screening',
  status text NOT NULL DEFAULT 'scheduled', scheduled_at timestamptz, duration_minutes integer,
  interviewer_id uuid, interviewer_name text, rating integer, recommendation text, feedback text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.offer_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  requisition_id uuid REFERENCES public.job_requisitions(id) ON DELETE SET NULL,
  offered_position text NOT NULL, offered_department text NOT NULL, offered_salary numeric,
  offer_date date NOT NULL DEFAULT current_date, expiry_date date, joining_date date,
  status text NOT NULL DEFAULT 'pending', offer_letter_url text, notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.performance_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  review_cycle text NOT NULL, goal_title text NOT NULL, description text, target_date date,
  weightage numeric, status text NOT NULL DEFAULT 'pending',
  self_rating integer, self_comments text, manager_rating integer, manager_comments text, created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.performance_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  review_period_start date NOT NULL, review_period_end date NOT NULL, review_date date DEFAULT current_date,
  reviewed_by text NOT NULL, status text DEFAULT 'draft',
  overall_rating numeric, competency_score numeric, kra_achievement numeric, ranking_in_team integer,
  promotion_potential text, career_interests text, strengths text, weaknesses text, training_needs text,
  next_steps text, employee_comments text, acknowledged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.manager_feedback_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  review_cycle text NOT NULL, feedback_type text NOT NULL DEFAULT 'general', rating integer,
  feedback_text text, given_by text, feedback_date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.training_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  program_name text NOT NULL, training_type text NOT NULL DEFAULT 'internal', department text,
  trainer text, start_date date NOT NULL, end_date date, duration_hours numeric, cost numeric,
  status text NOT NULL DEFAULT 'scheduled', score numeric, feedback text, certificate_url text, notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_paths (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, description text, status text NOT NULL DEFAULT 'draft', created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_path_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id uuid NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  role_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_path_trails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id uuid NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  name text NOT NULL, description text, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trail_id uuid NOT NULL REFERENCES public.learning_path_trails(id) ON DELETE CASCADE,
  title text NOT NULL, content_type text NOT NULL DEFAULT 'text', content_text text, content_url text,
  duration_minutes integer, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_module_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.learning_modules(id) ON DELETE CASCADE,
  question text NOT NULL, options jsonb NOT NULL DEFAULT '[]', correct_answer integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id uuid NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'enrolled', progress_percent integer NOT NULL DEFAULT 0,
  enrolled_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz,
  UNIQUE (learning_path_id, employee_id)
);
CREATE TABLE public.attendance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  store_id uuid REFERENCES public.stores(id) ON DELETE SET NULL,
  attendance_date date NOT NULL DEFAULT current_date,
  check_in_time timestamptz, check_in_photo_url text, check_in_latitude numeric, check_in_longitude numeric, check_in_address text,
  check_out_time timestamptz, check_out_photo_url text, check_out_latitude numeric, check_out_longitude numeric, check_out_address text,
  total_hours numeric, status text DEFAULT 'present', notes text,
  face_verification_status text, face_match_score numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, attendance_date),
  UNIQUE (employee_id, attendance_date)
);
CREATE TABLE public.leave_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, description text, max_per_year numeric, is_paid boolean DEFAULT true,
  carry_forward boolean DEFAULT false, max_carry_forward numeric, min_notice_days integer DEFAULT 0,
  requires_approval boolean DEFAULT true, status text DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.leave_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id) ON DELETE CASCADE,
  year integer NOT NULL,
  opening_balance numeric DEFAULT 0, granted numeric DEFAULT 0, used numeric DEFAULT 0, pending numeric DEFAULT 0, lapsed numeric DEFAULT 0,
  available numeric GENERATED ALWAYS AS (COALESCE(opening_balance,0) + COALESCE(granted,0) - COALESCE(used,0) - COALESCE(lapsed,0)) STORED,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, leave_type_id, year)
);
CREATE TABLE public.leave_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type_id uuid NOT NULL REFERENCES public.leave_types(id),
  from_date date NOT NULL, to_date date NOT NULL, days_count numeric NOT NULL, half_day_type text, reason text,
  status text DEFAULT 'pending', approved_by text, approved_at timestamptz, rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL, date date NOT NULL, type text NOT NULL DEFAULT 'public', is_optional boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text; hr text := '(select public.can_manage_hr((select auth.uid())))';
BEGIN
  FOREACH t IN ARRAY ARRAY['employees','employee_attachments','employee_performance_records','employee_transfer_history','employee_feedback',
    'employee_offboarding','job_requisitions','requisition_store_allocations','candidates','candidate_documents','interview_rounds','offer_letters',
    'performance_goals','performance_reviews','manager_feedback_entries','training_programs','learning_paths','learning_path_roles',
    'learning_path_trails','learning_modules','learning_module_questions','learning_enrollments','attendance_records','leave_types',
    'leave_balances','leave_requests','holidays','app_settings'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "HR adds %s" ON public.%I FOR INSERT TO authenticated WITH CHECK (%s%s)', t, t, hr,
      CASE t
        WHEN 'employee_feedback' THEN ' OR reviewer_id = (select auth.uid())'
        WHEN 'learning_enrollments' THEN ' OR employee_id IN (select public.my_employee_ids())'
        WHEN 'attendance_records' THEN ' OR (user_id = (select auth.uid()) AND attendance_date >= current_date - 1 AND attendance_date <= current_date + 1)'
        WHEN 'leave_requests' THEN ' OR (user_id = (select auth.uid()) AND status = ''pending'')'
        ELSE '' END);
    EXECUTE format('CREATE POLICY "HR updates %s" ON public.%I FOR UPDATE TO authenticated USING (%s%s) WITH CHECK (%s%s)', t, t, hr,
      CASE t
        WHEN 'learning_enrollments' THEN ' OR employee_id IN (select public.my_employee_ids())'
        WHEN 'attendance_records' THEN ' OR (user_id = (select auth.uid()) AND attendance_date >= current_date - 1)'
        ELSE '' END, hr,
      CASE t
        WHEN 'learning_enrollments' THEN ' OR employee_id IN (select public.my_employee_ids())'
        WHEN 'attendance_records' THEN ' OR (user_id = (select auth.uid()) AND attendance_date >= current_date - 1)'
        ELSE '' END);
    EXECUTE format('CREATE POLICY "HR deletes %s" ON public.%I FOR DELETE TO authenticated USING (%s)', t, t, hr);
    EXECUTE format('CREATE POLICY "View %s" ON public.%I FOR SELECT TO authenticated USING (%s)', t, t,
      CASE
        WHEN t IN ('learning_paths','learning_path_roles','learning_path_trails','learning_modules','learning_module_questions','leave_types','holidays','app_settings') THEN 'true'
        WHEN t = 'employees' THEN hr || ' OR id IN (select public.my_employee_ids())'
        WHEN t IN ('employee_attachments','employee_performance_records','employee_transfer_history','employee_offboarding','performance_goals',
          'performance_reviews','manager_feedback_entries','training_programs','learning_enrollments') THEN hr || ' OR employee_id IN (select public.my_employee_ids())'
        WHEN t = 'employee_feedback' THEN hr || ' OR reviewer_id = (select auth.uid()) OR employee_id IN (select public.my_employee_ids())'
        WHEN t IN ('attendance_records','leave_balances','leave_requests') THEN hr || ' OR user_id = (select auth.uid()) OR employee_id IN (select public.my_employee_ids())'
        ELSE hr END);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['employees','employee_feedback','employee_offboarding','job_requisitions','candidates','interview_rounds','offer_letters',
    'performance_goals','performance_reviews','training_programs','learning_paths','attendance_records','leave_balances','leave_requests','holidays','app_settings'] LOOP
    EXECUTE format('CREATE TRIGGER touch_%s BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', t, t);
  END LOOP;
END $$;

REVOKE EXECUTE ON FUNCTION public.can_manage_hr(uuid), public.my_employee_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_hr(uuid), public.my_employee_ids() TO authenticated, service_role;

-- Leave balances follow requests: pending on apply, used on approval
CREATE FUNCTION public.sync_leave_balance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE y integer := extract(year from NEW.from_date);
BEGIN
  IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.leave_balances (user_id, leave_type_id, year, granted)
  SELECT NEW.user_id, NEW.leave_type_id, y, COALESCE(max_per_year, 0) FROM public.leave_types WHERE id = NEW.leave_type_id
  ON CONFLICT (user_id, leave_type_id, year) DO NOTHING;

  IF TG_OP = 'UPDATE' THEN
    UPDATE public.leave_balances SET
      pending = pending - CASE WHEN OLD.status = 'pending' THEN OLD.days_count ELSE 0 END,
      used = used - CASE WHEN OLD.status = 'approved' THEN OLD.days_count ELSE 0 END
    WHERE user_id = OLD.user_id AND leave_type_id = OLD.leave_type_id AND year = extract(year from OLD.from_date);
  END IF;
  UPDATE public.leave_balances SET
    pending = pending + CASE WHEN NEW.status = 'pending' THEN NEW.days_count ELSE 0 END,
    used = used + CASE WHEN NEW.status = 'approved' THEN NEW.days_count ELSE 0 END
  WHERE user_id = NEW.user_id AND leave_type_id = NEW.leave_type_id AND year = y;
  RETURN NEW;
END $$;
CREATE TRIGGER sync_leave_balance AFTER INSERT OR UPDATE OF status ON public.leave_requests FOR EACH ROW EXECUTE FUNCTION public.sync_leave_balance();

CREATE INDEX ON public.employees (user_id);
CREATE INDEX ON public.employees (lower(email));
CREATE INDEX ON public.employees (store_id);
CREATE INDEX ON public.employees (manager_id);
CREATE INDEX ON public.employee_attachments (employee_id);
CREATE INDEX ON public.employee_performance_records (employee_id);
CREATE INDEX ON public.employee_transfer_history (employee_id);
CREATE INDEX ON public.employee_transfer_history (from_store_id);
CREATE INDEX ON public.employee_transfer_history (to_store_id);
CREATE INDEX ON public.employee_feedback (employee_id);
CREATE INDEX ON public.employee_feedback (reviewer_id);
CREATE INDEX ON public.employee_offboarding (employee_id);
CREATE INDEX ON public.job_requisitions (store_id);
CREATE INDEX ON public.requisition_store_allocations (store_id);
CREATE INDEX ON public.candidates (requisition_id);
CREATE INDEX ON public.candidate_documents (candidate_id);
CREATE INDEX ON public.interview_rounds (candidate_id);
CREATE INDEX ON public.offer_letters (candidate_id);
CREATE INDEX ON public.offer_letters (requisition_id);
CREATE INDEX ON public.performance_goals (employee_id);
CREATE INDEX ON public.performance_reviews (employee_id);
CREATE INDEX ON public.manager_feedback_entries (employee_id);
CREATE INDEX ON public.training_programs (employee_id);
CREATE INDEX ON public.learning_path_roles (learning_path_id);
CREATE INDEX ON public.learning_path_trails (learning_path_id);
CREATE INDEX ON public.learning_modules (trail_id);
CREATE INDEX ON public.learning_module_questions (module_id);
CREATE INDEX ON public.learning_enrollments (employee_id);
CREATE INDEX ON public.attendance_records (store_id);
CREATE INDEX ON public.attendance_records (attendance_date);
CREATE INDEX ON public.leave_balances (employee_id);
CREATE INDEX ON public.leave_balances (leave_type_id);
CREATE INDEX ON public.leave_requests (user_id, created_at DESC);
CREATE INDEX ON public.leave_requests (employee_id);
CREATE INDEX ON public.leave_requests (leave_type_id);

INSERT INTO public.leave_types (name, description, max_per_year, is_paid, carry_forward, max_carry_forward, min_notice_days) VALUES
('Casual Leave','Short personal leave',12,true,false,0,1),
('Sick Leave','Illness or medical',12,true,false,0,0),
('Earned Leave','Planned annual leave',18,true,true,30,7),
('Unpaid Leave','Leave without pay',null,false,false,0,1);

-- Private file storage policies
CREATE POLICY "Signed-in users view VM photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'vm-images');
CREATE POLICY "Signed-in users upload VM photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'vm-images');
CREATE POLICY "HR views HR files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('employee-documents','candidate-documents') AND ((select public.can_manage_hr((select auth.uid()))) OR (storage.foldername(name))[2] = (select auth.uid())::text));
CREATE POLICY "HR uploads HR files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('employee-documents','candidate-documents') AND ((select public.can_manage_hr((select auth.uid()))) OR (storage.foldername(name))[2] = (select auth.uid())::text));
