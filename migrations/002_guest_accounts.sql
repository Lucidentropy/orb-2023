-- Guest accounts have no way to sign in until they're upgraded with an email or a linked provider.
ALTER TABLE users ADD COLUMN anonymous boolean NOT NULL DEFAULT false;
CREATE INDEX users_anonymous_idx ON users (created_at) WHERE anonymous;
