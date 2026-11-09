
-- ============================================
-- CLINIC APPOINTMENT MANAGEMENT SYSTEM
-- STAGE 2: DATABASE SCHEMA
-- ============================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================
-- 2. PROFILES TABLE
-- ============================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'patient'
        CHECK (role IN ('patient', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 3. DOCTORS TABLE
-- ============================================

CREATE TABLE public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    specialty TEXT NOT NULL,
    description TEXT,
    consultation_fee NUMERIC(10,2)
        CHECK (consultation_fee IS NULL OR consultation_fee >= 0),
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- 4. APPOINTMENTS TABLE
-- ============================================

CREATE TABLE public.appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    patient_id UUID NOT NULL
        REFERENCES public.profiles(id) ON DELETE RESTRICT,

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id) ON DELETE RESTRICT,

    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    reason TEXT NOT NULL,
    notes TEXT,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'confirmed',
            'completed',
            'cancelled',
            'rejected'
        )),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_appointment_time
        CHECK (end_time > start_time)
);

-- Prevent overlapping appointments for the same doctor.
-- Cancelled and rejected appointments do not block time slots.

ALTER TABLE public.appointments
ADD CONSTRAINT no_overlapping_appointments
EXCLUDE USING gist (
    doctor_id WITH =,
    tsrange(
        appointment_date + start_time,
        appointment_date + end_time,
        '[)'
    ) WITH &&
)
WHERE (status IN ('pending', 'confirmed'));

-- ============================================
-- 5. DOCTOR SCHEDULES TABLE
-- ============================================

CREATE TABLE public.doctor_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id) ON DELETE CASCADE,

    day_of_week SMALLINT NOT NULL
        CHECK (day_of_week BETWEEN 0 AND 6),

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    slot_duration INTEGER NOT NULL DEFAULT 30
        CHECK (slot_duration > 0),

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT valid_schedule_time
        CHECK (end_time > start_time),

    CONSTRAINT unique_doctor_schedule
        UNIQUE (doctor_id, day_of_week)
);

-- ============================================
-- 6. DOCTOR UNAVAILABLE DATES TABLE
-- ============================================

CREATE TABLE public.doctor_unavailable_dates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    doctor_id UUID NOT NULL
        REFERENCES public.doctors(id) ON DELETE CASCADE,

    unavailable_date DATE NOT NULL,

    reason TEXT,

    CONSTRAINT unique_doctor_unavailable_date
        UNIQUE (doctor_id, unavailable_date)
);

-- ============================================
-- 7. DATABASE INDEXES
-- ============================================

CREATE INDEX idx_appointments_patient
ON public.appointments(patient_id);

CREATE INDEX idx_appointments_doctor
ON public.appointments(doctor_id);

CREATE INDEX idx_appointments_date
ON public.appointments(appointment_date);

CREATE INDEX idx_appointments_status
ON public.appointments(status);

CREATE INDEX idx_doctors_specialty
ON public.doctors(specialty);

CREATE INDEX idx_doctor_schedules_doctor
ON public.doctor_schedules(doctor_id);

CREATE INDEX idx_unavailable_dates_doctor
ON public.doctor_unavailable_dates(doctor_id);

-- ============================================
-- 8. AUTOMATIC PROFILE CREATION
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        phone,
        role
    )
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
            'New Patient'
        ),
        NEW.email,
        NEW.raw_user_meta_data ->> 'phone',
        'patient'
    );

    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 9. AUTOMATIC UPDATED_AT TIMESTAMP
-- ============================================

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER set_appointment_updated_at
BEFORE UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- 10. ADMIN ROLE CHECK
-- ============================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = (SELECT auth.uid())
        AND role = 'admin'
    );
$$;

-- ============================================
-- 11. PROFILE ROLE PROTECTION
-- ============================================

CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF OLD.role IS DISTINCT FROM NEW.role
       AND (SELECT auth.uid()) IS NOT NULL
       AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'You cannot change your own role.';
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER protect_profile_role_trigger
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_role();

-- ============================================
-- 12. PATIENT APPOINTMENT UPDATE PROTECTION
-- ============================================

CREATE OR REPLACE FUNCTION public.protect_patient_appointment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF (SELECT auth.uid()) = OLD.patient_id
       AND NOT public.is_admin() THEN

        IF OLD.status NOT IN ('pending', 'confirmed') THEN
            RAISE EXCEPTION 'This appointment can no longer be modified.';
        END IF;

        IF NEW.patient_id IS DISTINCT FROM OLD.patient_id
           OR NEW.doctor_id IS DISTINCT FROM OLD.doctor_id
           OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
            RAISE EXCEPTION 'Unauthorized appointment modification.';
        END IF;

        IF NEW.status IS DISTINCT FROM OLD.status
           AND NEW.status <> 'cancelled' THEN
            RAISE EXCEPTION 'Patients can only cancel their appointments.';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

CREATE TRIGGER protect_patient_appointment_trigger
BEFORE UPDATE ON public.appointments
FOR EACH ROW
EXECUTE FUNCTION public.protect_patient_appointment();

-- ============================================
-- 13. ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_unavailable_dates ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 14. PROFILES POLICIES
-- ============================================

CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
);

CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (
    id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
)
WITH CHECK (
    id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
);

-- ============================================
-- 15. DOCTORS POLICIES
-- ============================================

CREATE POLICY "Authenticated users can view active doctors"
ON public.doctors
FOR SELECT
TO authenticated
USING (
    is_active = TRUE
    OR (SELECT public.is_admin())
);

CREATE POLICY "Admins can insert doctors"
ON public.doctors
FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Admins can update doctors"
ON public.doctors
FOR UPDATE
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "Admins can delete doctors"
ON public.doctors
FOR DELETE
TO authenticated
USING ((SELECT public.is_admin()));

-- ============================================
-- 16. APPOINTMENTS POLICIES
-- ============================================

CREATE POLICY "Patients can view their appointments"
ON public.appointments
FOR SELECT
TO authenticated
USING (
    patient_id = (SELECT auth.uid())
    OR (SELECT public.is_admin())
);

CREATE POLICY "Patients can create appointments"
ON public.appointments
FOR INSERT
TO authenticated
WITH CHECK (
    patient_id = (SELECT auth.uid())
    AND status = 'pending'
);

CREATE POLICY "Patients can update their appointments"
ON public.appointments
FOR UPDATE
TO authenticated
USING (
    patient_id = (SELECT auth.uid())
    AND status IN ('pending', 'confirmed')
)
WITH CHECK (
    patient_id = (SELECT auth.uid())
);

CREATE POLICY "Admins can manage appointments"
ON public.appointments
FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- ============================================
-- 17. DOCTOR SCHEDULE POLICIES
-- ============================================

CREATE POLICY "Users can view available schedules"
ON public.doctor_schedules
FOR SELECT
TO authenticated
USING (
    is_available = TRUE
    OR (SELECT public.is_admin())
);

CREATE POLICY "Admins can manage schedules"
ON public.doctor_schedules
FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- ============================================
-- 18. DOCTOR UNAVAILABLE DATE POLICIES
-- ============================================

CREATE POLICY "Users can view unavailable dates"
ON public.doctor_unavailable_dates
FOR SELECT
TO authenticated
USING (TRUE);

CREATE POLICY "Admins can manage unavailable dates"
ON public.doctor_unavailable_dates
FOR ALL
TO authenticated
USING ((SELECT public.is_admin()))
WITH CHECK ((SELECT public.is_admin()));

-- ============================================
-- END OF DATABASE SCHEMA
-- ============================================
