-- A disabled account can't sign in and its sessions stop working, but nothing is deleted.
ALTER TABLE users
	ADD COLUMN disabled_at timestamptz,
	ADD COLUMN disabled_reason text;
