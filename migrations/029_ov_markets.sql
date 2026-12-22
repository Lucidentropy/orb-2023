-- How far trading has pushed each good's price at each Orbital Velocity port, and when.
CREATE TABLE ov_markets (
	port text NOT NULL,
	good text NOT NULL,
	pressure double precision NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (port, good)
);
