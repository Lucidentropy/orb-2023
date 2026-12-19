-- How long an LFG group waits for people, and the extra messages posted about it.
ALTER TABLE orbot_lfg_groups
	ADD COLUMN hours integer NOT NULL DEFAULT 12 CHECK (hours > 0),
	ADD COLUMN closes_at timestamptz NOT NULL DEFAULT now() + interval '12 hours',
	-- Its host has been asked whether they're still looking.
	ADD COLUMN asked boolean NOT NULL DEFAULT false,
	ADD COLUMN ask_id text,
	ADD COLUMN pinged_at timestamptz,
	ADD COLUMN ping_id text;

-- When each member last pinged a game's role, so closing a group and posting it again can't skip the wait.
CREATE TABLE orbot_lfg_pings (
	guild_id text NOT NULL,
	user_id text NOT NULL,
	game text NOT NULL,
	pinged_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (guild_id, user_id, game)
);
