/*
# Add valor_clinica to repasses_particulares

1. Modified Tables
- `repasses_particulares`: adds `valor_clinica` (numeric, NOT NULL, default 0).
  The Particulares screen already saves this field; it was missing in the live
  table, which caused inserts/updates sending it to fail.

2. Security
- No policy changes: the table already has RLS enabled with authenticated
  CRUD policies, and table-level grants cover the new column.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'repasses_particulares'
      AND column_name = 'valor_clinica'
  ) THEN
    ALTER TABLE repasses_particulares ADD COLUMN valor_clinica numeric NOT NULL DEFAULT 0;
  END IF;
END $$;
