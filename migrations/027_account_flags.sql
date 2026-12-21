-- Flags give one account a right or a state on top of its role, such as {"ADMIN_VIEWER": true}.
-- A missing flag is unset; OV_PLAYER uses false for a pilot who has been banned.
ALTER TABLE users ADD COLUMN flags jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(flags) = 'object');

-- Viewer was a role; it's now the ADMIN_VIEWER flag on a member.
UPDATE users SET role = 'member', flags = flags || '{"ADMIN_VIEWER": true}' WHERE role = 'viewer';
ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('guest', 'member', 'officer', 'admin', 'owner'));

-- Everyone with a pilot saved has already played.
UPDATE users SET flags = flags || '{"OV_PLAYER": true}'
WHERE id IN (SELECT user_id FROM game_saves WHERE game = 'orbital-velocity');
