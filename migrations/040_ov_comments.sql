-- What pilots have written under the pages of Orbital Velocity's Codex. Removed ones stay, with who removed them.
CREATE TABLE ov_comments (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	page text NOT NULL,
	user_id uuid REFERENCES users (id) ON DELETE SET NULL,
	message text NOT NULL,
	spoiler boolean NOT NULL DEFAULT false,
	created_at timestamptz NOT NULL DEFAULT now(),
	removed_at timestamptz,
	removed_by uuid REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX ov_comments_page ON ov_comments (page, id DESC) WHERE removed_at IS NULL;
