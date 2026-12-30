-- Save Gauntlet results to the account.
--
-- One row per user and module. It lives in its own table because the number of
-- rows in public.progress is shown as "Lessons completed".

CREATE TABLE IF NOT EXISTS public.gauntlet_results (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id INTEGER NOT NULL CHECK (module_id > 0),
  score INTEGER NOT NULL CHECK (score >= 0),
  xp_awarded BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, module_id)
);

ALTER TABLE public.gauntlet_results ENABLE ROW LEVEL SECURITY;

-- Users can read their own results. There are no write policies on purpose:
-- the only way to write is record_gauntlet_result(), which pays XP once.
DROP POLICY IF EXISTS "Users can view their own gauntlet results" ON public.gauntlet_results;
CREATE POLICY "Users can view their own gauntlet results" ON public.gauntlet_results
  FOR SELECT USING (auth.uid() = user_id);

REVOKE ALL ON public.gauntlet_results FROM anon, authenticated;
GRANT SELECT ON public.gauntlet_results TO authenticated;

-- Saves the latest attempt for the signed-in user and returns the XP it earned.
-- The first pass on a module earns 500; everything else earns 0. The result and
-- the XP are saved together or not at all.
CREATE OR REPLACE FUNCTION public.record_gauntlet_result(
  p_module_id INTEGER,
  p_score INTEGER,
  p_passed BOOLEAN
)
RETURNS INTEGER AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_xp INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- The upsert locks the row, so two attempts arriving together take turns.
  INSERT INTO public.gauntlet_results (user_id, module_id, score)
  VALUES (v_user_id, p_module_id, p_score)
  ON CONFLICT (user_id, module_id)
  DO UPDATE SET score = EXCLUDED.score, completed_at = now();

  IF p_passed THEN
    UPDATE public.gauntlet_results
    SET xp_awarded = true
    WHERE user_id = v_user_id AND module_id = p_module_id AND NOT xp_awarded;

    IF FOUND THEN
      v_xp := 500;
      UPDATE public.profiles SET total_xp = total_xp + v_xp WHERE user_id = v_user_id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Profile not found';
      END IF;
    END IF;
  END IF;

  RETURN v_xp;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

REVOKE ALL ON FUNCTION public.record_gauntlet_result(INTEGER, INTEGER, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_gauntlet_result(INTEGER, INTEGER, BOOLEAN) TO authenticated;
