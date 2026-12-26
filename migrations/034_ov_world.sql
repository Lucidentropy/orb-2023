-- What admins have changed about Orbital Velocity's shared world: community goals, events and travelling pilots.
CREATE TABLE ov_world (
	kind text NOT NULL,
	id text NOT NULL,
	value jsonb NOT NULL,
	changed_by uuid REFERENCES users (id) ON DELETE SET NULL,
	changed_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (kind, id)
);
