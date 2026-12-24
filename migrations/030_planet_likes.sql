-- How often visitors liked each planet on Orbital Velocity's title screen, by its seed.
CREATE TABLE planet_likes (
	seed integer PRIMARY KEY,
	likes integer NOT NULL DEFAULT 1,
	first_liked_at timestamptz NOT NULL DEFAULT now(),
	last_liked_at timestamptz NOT NULL DEFAULT now()
);
