-- Voice channels Orbot made for LFG groups. One outlives its group while people are still in it.
CREATE TABLE orbot_lfg_rooms (
	channel_id text PRIMARY KEY,
	guild_id text NOT NULL,
	group_id bigint UNIQUE REFERENCES orbot_lfg_groups (id) ON DELETE SET NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);
