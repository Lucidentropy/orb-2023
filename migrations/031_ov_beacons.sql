-- Messages that Orbital Velocity players leave floating in space for others to find.
CREATE TABLE ov_beacons (
	id uuid PRIMARY KEY,
	system text NOT NULL,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	author text NOT NULL,
	message text NOT NULL,
	x double precision NOT NULL,
	y double precision NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	removed_at timestamptz,
	removed_by uuid REFERENCES users (id) ON DELETE SET NULL
);
