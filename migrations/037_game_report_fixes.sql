-- Messages telling whoever sent a report that it's fixed, queued when it's marked done.
-- Each waits for a build of the site made after queued_at.
CREATE TABLE game_report_fixes (
	report_id integer PRIMARY KEY REFERENCES game_reports (id) ON DELETE CASCADE,
	queued_at timestamptz NOT NULL DEFAULT now(),
	sent_at timestamptz,
	problem text
);
