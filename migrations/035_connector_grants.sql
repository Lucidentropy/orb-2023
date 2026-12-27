-- What the Claude connector was let in with. The id is a SHA-256 hash, as for sessions.
CREATE TABLE connector_grants (
	id text PRIMARY KEY,
	kind text NOT NULL CHECK (kind IN ('code', 'access', 'refresh')),
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	auth_version integer NOT NULL,
	client_id text NOT NULL,
	challenge text,
	created_at timestamptz NOT NULL DEFAULT now(),
	expires_at timestamptz NOT NULL
);

CREATE INDEX connector_grants_user ON connector_grants (user_id);
CREATE INDEX connector_grants_expiry ON connector_grants (expires_at);
