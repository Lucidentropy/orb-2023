-- Likes for seeds from the Planet Creator that aren't a plain number: phenomena, and anything changed by hand.
CREATE TABLE creation_likes (
	seed text PRIMARY KEY,
	likes integer NOT NULL DEFAULT 1,
	first_liked_at timestamptz NOT NULL DEFAULT now(),
	last_liked_at timestamptz NOT NULL DEFAULT now()
);
