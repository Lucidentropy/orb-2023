-- Every delivery pilots have made toward Orbital Velocity's shared projects, such as rebuilding a station.
CREATE TABLE ov_project_deliveries (
	id uuid PRIMARY KEY,
	project text NOT NULL,
	pilot uuid REFERENCES users (id) ON DELETE SET NULL,
	delivered_at timestamptz NOT NULL DEFAULT now()
);
