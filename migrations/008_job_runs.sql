-- One row per run of a scheduled job, for the admin Jobs page. Old runs are pruned as new ones finish.
CREATE TABLE job_runs (
	id bigserial PRIMARY KEY,
	job text NOT NULL,
	trigger text NOT NULL DEFAULT 'schedule' CHECK (trigger IN ('schedule', 'manual')),
	started_at timestamptz NOT NULL DEFAULT now(),
	finished_at timestamptz,
	ok boolean,
	error text,
	details jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX job_runs_job_idx ON job_runs (job, started_at DESC);
