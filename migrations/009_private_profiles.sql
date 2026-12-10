-- Lets a profile be hidden from everyone but its owner and admins.
ALTER TABLE profiles DROP CONSTRAINT profiles_visibility_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_visibility_check CHECK (visibility IN ('public', 'members', 'private'));
