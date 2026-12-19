-- Each member's own settings for a game, such as its graphics options.
CREATE TABLE game_options (
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	game text NOT NULL,
	options jsonb NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, game)
);
