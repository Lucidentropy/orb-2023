-- Which copy of the site runs Orbot. Only one may be connected at a time.
CREATE TABLE orbot_lease (
	id boolean PRIMARY KEY DEFAULT true CHECK (id),
	instance text NOT NULL,
	host text NOT NULL,
	dev boolean NOT NULL,
	started_at timestamptz NOT NULL DEFAULT now(),
	seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE orbot_settings (
	key text PRIMARY KEY,
	value text NOT NULL,
	updated_at timestamptz NOT NULL DEFAULT now()
);

-- The Custom-VC channel in the Orb server: joining it makes a room.
INSERT INTO orbot_settings (key, value) VALUES ('rooms_hub', '1580697309140754544');

-- Voice channels Orbot made for members, so it can remove them once empty, even after a restart.
CREATE TABLE orbot_rooms (
	channel_id text PRIMARY KEY,
	owner_id text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now()
);
