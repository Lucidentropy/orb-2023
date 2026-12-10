-- Existing email links may have been recorded by analytics.
DELETE FROM email_tokens;
-- Discard existing sessions for accounts exposed to the former passwordless login decision.
DELETE FROM sessions s USING users u WHERE s.user_id = u.id AND u.email IS NOT NULL AND u.password_hash IS NULL;

DO $$
BEGIN
	IF to_regclass('page_hits') IS NOT NULL THEN
		UPDATE page_hits SET path = '/redacted' WHERE path ~* '^/(reset-password|verify-email|auth)(/|[?]|$)';
	END IF;
END $$;
CREATE UNIQUE INDEX email_tokens_user_purpose ON email_tokens(user_id, purpose);

ALTER TABLE users ADD COLUMN auth_version integer NOT NULL DEFAULT 1;
ALTER TABLE users ADD COLUMN handle text;
WITH names AS (
	SELECT id, trim(both '-' from regexp_replace(lower(display_name), '[^[:alnum:]]+', '-', 'g')) AS slug, created_at FROM users
), ranked AS (
	SELECT *, row_number() OVER (PARTITION BY slug ORDER BY created_at, id) AS n FROM names
)
UPDATE users u SET handle = CASE WHEN slug <> '' AND n = 1 THEN slug ELSE slug || '~' || u.id END
FROM ranked WHERE ranked.id = u.id;
ALTER TABLE users ALTER COLUMN handle SET NOT NULL;
CREATE UNIQUE INDEX users_handle_key ON users(handle);

CREATE FUNCTION account_handle() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE slug text := trim(both '-' from regexp_replace(lower(NEW.display_name), '[^[:alnum:]]+', '-', 'g'));
BEGIN
	PERFORM pg_advisory_xact_lock(hashtext(slug));
	IF slug = '' OR EXISTS (SELECT FROM users WHERE handle = slug AND id <> NEW.id) THEN
		slug := slug || '~' || NEW.id;
	END IF;
	NEW.handle := slug;
	RETURN NEW;
END $$;
CREATE TRIGGER assign_account_handle BEFORE INSERT OR UPDATE OF display_name ON users
FOR EACH ROW EXECUTE FUNCTION account_handle();

CREATE FUNCTION provider_credential_removed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	UPDATE users SET auth_version = auth_version + 1 WHERE id = OLD.user_id;
	RETURN NULL;
END $$;
CREATE TRIGGER provider_removed AFTER DELETE ON oauth_accounts
FOR EACH ROW EXECUTE FUNCTION provider_credential_removed();
CREATE TRIGGER provider_replaced AFTER UPDATE OF provider_user_id ON oauth_accounts
FOR EACH ROW WHEN (OLD.provider_user_id IS DISTINCT FROM NEW.provider_user_id) EXECUTE FUNCTION provider_credential_removed();

CREATE TABLE auth_flows (
	id text PRIMARY KEY,
	purpose text NOT NULL,
	session_id text REFERENCES sessions(id) ON DELETE CASCADE,
	expires_at timestamptz NOT NULL
);
CREATE INDEX auth_flows_expiry ON auth_flows(expires_at);

CREATE FUNCTION account_credentials_changed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF OLD.email IS DISTINCT FROM NEW.email OR OLD.password_hash IS DISTINCT FROM NEW.password_hash THEN
		DELETE FROM email_tokens WHERE user_id = NEW.id;
	END IF;
	IF OLD.password_hash IS DISTINCT FROM NEW.password_hash OR OLD.email IS DISTINCT FROM NEW.email
		OR OLD.disabled_at IS DISTINCT FROM NEW.disabled_at OR OLD.totp_enabled_at IS DISTINCT FROM NEW.totp_enabled_at THEN
		NEW.auth_version := OLD.auth_version + 1;
	END IF;
	IF (OLD.anonymous AND NOT NEW.anonymous) OR (OLD.disabled_at IS NULL AND NEW.disabled_at IS NOT NULL) THEN
		DELETE FROM sessions WHERE user_id = NEW.id;
	END IF;
	RETURN NEW;
END $$;
CREATE TRIGGER account_security_update BEFORE UPDATE OF email, password_hash, disabled_at, anonymous, totp_enabled_at ON users
FOR EACH ROW EXECUTE FUNCTION account_credentials_changed();
