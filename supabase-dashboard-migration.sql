-- YojanaSetu Dashboard Migration. Run once in the Supabase SQL Editor.
-- Keeps all existing data. Does NOT touch the schemes or document_registry tables.
-- Also enable Email sign-in in Supabase: Authentication > Providers > Email,
-- and add your site URL under Authentication > URL Configuration.

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS application_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheme_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('interested','preparing','ready','submitted','approved','rejected')),
  note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, scheme_id)
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE application_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_schemes ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_checklists ENABLE ROW LEVEL SECURITY;

-- Replace permissive policies with per-user RLS policies
DROP POLICY IF EXISTS "Allow all for saved_schemes" ON saved_schemes;
DROP POLICY IF EXISTS "Allow all for user_checklists" ON saved_schemes;
DROP POLICY IF EXISTS "Allow all for user_checklists" ON user_checklists;

DROP POLICY IF EXISTS "own rows" ON saved_schemes;
DROP POLICY IF EXISTS "own rows" ON user_checklists;
DROP POLICY IF EXISTS "own rows" ON user_profiles;
DROP POLICY IF EXISTS "own rows" ON application_tracking;

CREATE POLICY "own rows" ON saved_schemes FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rows" ON user_checklists FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rows" ON user_profiles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own rows" ON application_tracking FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Extra hardening: keep stored data small and well-formed
ALTER TABLE application_tracking DROP CONSTRAINT IF EXISTS app_note_len, DROP CONSTRAINT IF EXISTS app_scheme_fmt;
ALTER TABLE application_tracking ADD CONSTRAINT app_note_len CHECK (char_length(note) <= 500);
ALTER TABLE application_tracking ADD CONSTRAINT app_scheme_fmt CHECK (scheme_id ~ '^[A-Za-z0-9_-]{1,80}$');
ALTER TABLE user_profiles DROP CONSTRAINT IF EXISTS profile_size;
ALTER TABLE user_profiles ADD CONSTRAINT profile_size CHECK (octet_length(profile::text) <= 10000);

-- Signed-out visitors get no access to personal tables, and nobody can write to the public catalog from the browser.
REVOKE ALL ON saved_schemes, user_checklists, user_profiles, application_tracking FROM anon;
REVOKE INSERT, UPDATE, DELETE ON schemes, document_registry FROM anon, authenticated;
