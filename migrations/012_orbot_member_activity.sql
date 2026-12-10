-- When each member last posted, reacted or was in voice, as Orbot saw it. Times only, never what was said.
CREATE TABLE orbot_member_activity (
	user_id text PRIMARY KEY,
	last_message_at timestamptz,
	last_voice_at timestamptz,
	last_reaction_at timestamptz
);
