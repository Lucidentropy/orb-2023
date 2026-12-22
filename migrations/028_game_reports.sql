-- Problems that testers report from inside a game.
CREATE TABLE game_reports (
	id serial PRIMARY KEY,
	game text NOT NULL,
	user_id uuid REFERENCES users (id) ON DELETE SET NULL,
	reporter text NOT NULL,
	kind text NOT NULL,
	areas text[] NOT NULL DEFAULT '{}',
	severity text NOT NULL,
	happens text NOT NULL,
	summary text NOT NULL,
	details text NOT NULL DEFAULT '',
	context jsonb NOT NULL DEFAULT '{}',
	status text NOT NULL DEFAULT 'open',
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX game_reports_game_status ON game_reports (game, status, created_at DESC);
