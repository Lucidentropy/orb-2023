-- The imported clips kept stray carriage returns and doubled spaces, which broke video addresses and split games in two.
UPDATE pogotron_clips SET token = btrim(token, E' \r\n\t') WHERE token <> btrim(token, E' \r\n\t');
UPDATE pogotron_clips SET game = regexp_replace(btrim(game), '\s+', ' ', 'g')
WHERE game <> regexp_replace(btrim(game), '\s+', ' ', 'g');
