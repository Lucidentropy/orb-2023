-- Admin actions and sensitive account events. Names are copied in so entries still read after an account is deleted.
CREATE TABLE audit_log (
	id bigserial PRIMARY KEY,
	at timestamptz NOT NULL DEFAULT now(),
	action text NOT NULL,
	actor_id uuid REFERENCES users (id) ON DELETE SET NULL,
	actor_name text,
	target_id uuid REFERENCES users (id) ON DELETE SET NULL,
	target_name text,
	ip text,
	details jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX audit_log_at_idx ON audit_log (at DESC);
CREATE INDEX audit_log_target_idx ON audit_log (target_id, at DESC);
CREATE INDEX audit_log_actor_idx ON audit_log (actor_id, at DESC);
CREATE INDEX audit_log_action_idx ON audit_log (action, at DESC);
