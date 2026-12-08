CREATE TABLE users (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	display_name text NOT NULL,
	avatar_url text,
	email text,
	email_verified_at timestamptz,
	password_hash text,
	role text NOT NULL DEFAULT 'guest' CHECK (role IN ('guest', 'member', 'officer', 'admin')),
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX users_display_name_key ON users (lower(display_name));
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

-- The id is a SHA-256 hash of the cookie token, so a database leak doesn't expose live sessions.
CREATE TABLE sessions (
	id text PRIMARY KEY,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	created_at timestamptz NOT NULL DEFAULT now(),
	last_seen_at timestamptz NOT NULL DEFAULT now(),
	expires_at timestamptz NOT NULL,
	ip text,
	user_agent text
);

CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE oauth_accounts (
	provider text NOT NULL,
	provider_user_id text NOT NULL,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	username text,
	created_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (provider, provider_user_id),
	UNIQUE (user_id, provider)
);

CREATE TABLE email_tokens (
	id text PRIMARY KEY,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	purpose text NOT NULL CHECK (purpose IN ('verify', 'reset')),
	email text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	expires_at timestamptz NOT NULL
);

CREATE INDEX email_tokens_user_id_idx ON email_tokens (user_id);
