-- Whether whoever sent the report has had their letter and credits for it in the game.
ALTER TABLE game_reports ADD COLUMN paid boolean NOT NULL DEFAULT false;
