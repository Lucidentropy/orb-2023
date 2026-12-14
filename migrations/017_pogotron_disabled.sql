-- Clips can be taken out of rotation by hand or after repeated failed loads; the date allows rolling a bad batch back.
ALTER TABLE pogotron_clips ADD COLUMN IF NOT EXISTS disabled_date TIMESTAMPTZ;
ALTER TABLE pogotron_clips ADD COLUMN IF NOT EXISTS disabled_reason TEXT;

-- One row per visitor whose player got a 403 or 404 for a clip; the address is stored hashed.
CREATE TABLE IF NOT EXISTS pogotron_clip_failures (
	clip_id INTEGER NOT NULL REFERENCES pogotron_clips (id) ON DELETE CASCADE,
	reporter TEXT NOT NULL,
	status INTEGER NOT NULL,
	reported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
	PRIMARY KEY (clip_id, reporter)
);
