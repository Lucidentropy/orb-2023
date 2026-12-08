-- Owner sits above admin. Only one account can hold it, and the site never grants or removes it:
-- it's set by hand in the database.
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('guest', 'member', 'officer', 'admin', 'owner'));
CREATE UNIQUE INDEX users_single_owner_idx ON users (role) WHERE role = 'owner';
