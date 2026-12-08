-- Profile details members fill in themselves; the handle, avatar and join date come from users.
CREATE TABLE profiles (
	user_id uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
	games text[] NOT NULL DEFAULT '{}',
	tribes_name text,
	gta_crew text,
	visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'members')),
	updated_at timestamptz NOT NULL DEFAULT now()
);

-- WoW characters from a linked Battle.net account, replaced each time the account is synced.
CREATE TABLE member_characters (
	realm_slug text NOT NULL,
	slug text NOT NULL,
	user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	name text NOT NULL,
	realm_name text NOT NULL,
	level int NOT NULL,
	class_id int,
	race_id int,
	faction text,
	synced_at timestamptz NOT NULL DEFAULT now(),
	PRIMARY KEY (realm_slug, slug)
);
CREATE INDEX member_characters_user_idx ON member_characters (user_id);
