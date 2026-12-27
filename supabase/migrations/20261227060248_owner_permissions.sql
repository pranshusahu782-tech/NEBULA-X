-- NEBULA X owner permissions upgrade

ALTER TABLE public.formula_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner manages formula library" ON public.formula_library;
CREATE POLICY "Owner manages formula library"
ON public.formula_library
FOR ALL
TO authenticated
USING (public.is_nebula_owner())
WITH CHECK (public.is_nebula_owner());

DROP POLICY IF EXISTS "Owner manages practice questions" ON public.practice_questions;
CREATE POLICY "Owner manages practice questions"
ON public.practice_questions
FOR ALL
TO authenticated
USING (public.is_nebula_owner())
WITH CHECK (public.is_nebula_owner());

DROP POLICY IF EXISTS "Owner manages practice tests" ON public.practice_tests;
CREATE POLICY "Owner manages practice tests"
ON public.practice_tests
FOR ALL
TO authenticated
USING (public.is_nebula_owner())
WITH CHECK (public.is_nebula_owner());

DROP POLICY IF EXISTS "Owner reads student profiles" ON public.user_profiles;
CREATE POLICY "Owner reads student profiles"
ON public.user_profiles
FOR SELECT
TO authenticated
USING (public.is_nebula_owner());
