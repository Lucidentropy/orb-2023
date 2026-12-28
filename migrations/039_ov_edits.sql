-- What creators have changed about Orbital Velocity's data in the Codex. The newest row for a field counts, and the others are its history.
CREATE TABLE ov_edits (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	kind text NOT NULL,
	record text NOT NULL,
	field text NOT NULL,
	-- Null puts back the game's own value.
	value jsonb,
	-- The game's own value when it was changed.
	was jsonb NOT NULL,
	changed_by uuid REFERENCES users (id) ON DELETE SET NULL,
	changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ov_edits_newest ON ov_edits (kind, record, field, id DESC);
