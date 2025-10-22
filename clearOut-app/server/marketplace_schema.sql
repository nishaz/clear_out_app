-- Add PayNow columns to listings table
ALTER TABLE public.listings 
  ADD COLUMN IF NOT EXISTS paynow_qr_url text,
  ADD COLUMN IF NOT EXISTS paynow_recipient text;

-- Add new columns to order table
ALTER TABLE public.order 
  ADD COLUMN IF NOT EXISTS total_amount numeric(10,2),
  ADD COLUMN IF NOT EXISTS buyer_paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS seller_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS quantity smallint NOT NULL DEFAULT 1;

-- Cart items for each user
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL,
  quantity smallint NOT NULL CHECK (quantity > 0),
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, listing_id)
);

-- Add FK constraint separately using exact column name from listings table
ALTER TABLE public.cart_items 
  ADD CONSTRAINT cart_items_listing_fk 
  FOREIGN KEY (listing_id) REFERENCES public.listings("listingID") ON DELETE CASCADE;

-- Payment confirmations by sellers
-- payment_confirmations deprecated due to simplified flow (kept for backward compatibility)
DO $$ BEGIN
  CREATE TABLE IF NOT EXISTS public.payment_confirmations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id bigint NOT NULL,
    confirmer_user_id uuid NOT NULL REFERENCES public.users(id),
    outcome text NOT NULL CHECK (outcome IN ('confirmed','rejected')),
    note text,
    created_at timestamptz DEFAULT now()
  );
  ALTER TABLE public.payment_confirmations 
    ADD CONSTRAINT IF NOT EXISTS payment_confirmations_order_fk 
    FOREIGN KEY (order_id) REFERENCES public.order("orderID") ON DELETE CASCADE;
EXCEPTION WHEN others THEN NULL; END $$;

-- Ensure FKs to custom users
ALTER TABLE IF EXISTS public.listings
  ADD CONSTRAINT IF NOT EXISTS listings_owner_fk
  FOREIGN KEY ("ownerID") REFERENCES public.users(id);

ALTER TABLE IF EXISTS public."order"
  ADD CONSTRAINT IF NOT EXISTS order_buyer_fk
  FOREIGN KEY ("buyerID") REFERENCES public.users(id);

-- Data fix: ensure active status for legacy rows
UPDATE public.listings SET status = 'active' WHERE status IS NULL;
