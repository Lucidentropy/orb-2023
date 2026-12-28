-- Earlier copies of members' saved games, which an admin can put back.
CREATE TABLE game_save_copies (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	game text NOT NULL,
	save jsonb NOT NULL,
	-- True for the save that a restore replaced.
	replaced boolean NOT NULL DEFAULT false,
	-- When the game was like this.
	created_at timestamptz NOT NULL DEFAULT now(),
	-- Set for one the player sent in from their browser, with the account's name if it was another that's gone.
	sent_at timestamptz,
	sent_from text
);

CREATE INDEX game_save_copies_newest ON game_save_copies (user_id, game, created_at DESC);
CREATE UNIQUE INDEX game_save_copies_sent ON game_save_copies (user_id, game) WHERE sent_at IS NOT NULL;
