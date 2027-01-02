-- Optional informational stock, not reservations. Existing ads remain unchanged.
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS available_quantity integer;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'panavisos_listing_available_quantity_range' AND conrelid = 'public.listings'::regclass) THEN
    ALTER TABLE public.listings ADD CONSTRAINT panavisos_listing_available_quantity_range CHECK (available_quantity IS NULL OR available_quantity BETWEEN 0 AND 100000);
  END IF;
END $$;
