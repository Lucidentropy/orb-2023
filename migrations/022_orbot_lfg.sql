-- Groups members have open through Orbot's LFG. A group is deleted when it's done.
CREATE TABLE orbot_lfg_groups (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	guild_id text NOT NULL,
	channel_id text NOT NULL,
	-- The group's post. Null only while it's being sent.
	message_id text UNIQUE,
	game text NOT NULL,
	activity text NOT NULL,
	size integer NOT NULL CHECK (size > 1),
	host_id text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	UNIQUE (guild_id, host_id)
);

-- Everyone in a group, its host included.
CREATE TABLE orbot_lfg_members (
	group_id bigint NOT NULL REFERENCES orbot_lfg_groups (id) ON DELETE CASCADE,
	user_id text NOT NULL,
	joined_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (group_id, user_id)
);

CREATE INDEX orbot_lfg_members_user ON orbot_lfg_members (user_id);
