ALTER TABLE conversion_jobs ADD COLUMN IF NOT EXISTS input_path text;
ALTER TABLE conversion_jobs ADD COLUMN IF NOT EXISTS output_path text;
