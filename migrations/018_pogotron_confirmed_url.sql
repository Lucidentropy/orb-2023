-- The address a clip's video last played from, tried first so players skip addresses that fail.
ALTER TABLE pogotron_clips ADD COLUMN IF NOT EXISTS confirmed_url TEXT;
