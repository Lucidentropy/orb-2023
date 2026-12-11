-- Viewer can open the admin pages but not run anything on them.
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('guest', 'member', 'officer', 'viewer', 'admin', 'owner'));
