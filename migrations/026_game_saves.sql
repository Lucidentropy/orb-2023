-- Where each member is in a game and what they have there.
CREATE TABLE game_saves (
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	game text NOT NULL,
	save jsonb NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (user_id, game)
);
