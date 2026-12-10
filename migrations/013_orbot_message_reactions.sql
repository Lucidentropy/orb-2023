-- How many of each emoji each message has, from history scans and kept current as reactions come and go.
CREATE TABLE orbot_message_reactions (
	message_id text NOT NULL,
	channel_id text NOT NULL,
	-- A custom emoji's ID, or the emoji itself.
	emoji text NOT NULL,
	emoji_name text NOT NULL,
	count integer NOT NULL,
	posted_at timestamptz NOT NULL,
	PRIMARY KEY (message_id, emoji)
);
CREATE INDEX orbot_message_reactions_emoji_idx ON orbot_message_reactions (emoji);
