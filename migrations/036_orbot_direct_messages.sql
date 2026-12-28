-- Whether whoever sent the report said Orbot may message them on Discord about it.
ALTER TABLE game_reports ADD COLUMN may_message boolean NOT NULL DEFAULT false;

-- Questions Orbot sent about reports, as direct messages. Answers are read from Discord and not kept here.
CREATE TABLE game_report_questions (
	message_id text PRIMARY KEY,
	report_id integer NOT NULL REFERENCES game_reports (id) ON DELETE CASCADE,
	channel_id text NOT NULL,
	sent_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX game_report_questions_report ON game_report_questions (report_id);
CREATE INDEX game_report_questions_channel ON game_report_questions (channel_id);

-- Game news that goes out as direct messages. finished_at stays null until every reader had their turn.
CREATE TABLE orbot_news (
	id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
	text text NOT NULL,
	created_at timestamptz NOT NULL DEFAULT now(),
	finished_at timestamptz
);

-- Members who asked for the news, and the last one each has had.
CREATE TABLE orbot_news_readers (
	user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
	last_news bigint NOT NULL DEFAULT 0,
	created_at timestamptz NOT NULL DEFAULT now()
);
