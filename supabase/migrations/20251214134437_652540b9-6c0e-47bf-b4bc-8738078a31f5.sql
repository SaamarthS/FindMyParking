-- Drop existing restrictive SELECT policies on bookings
DROP POLICY IF EXISTS "Users can view own bookings" ON bookings;
DROP POLICY IF EXISTS "Owners can view bookings for their listings" ON bookings;

-- Create new PERMISSIVE policies (default behavior uses OR logic)
CREATE POLICY "Users can view own bookings" 
  ON bookings FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Owners can view bookings for their listings"
  ON bookings FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM listings 
    WHERE listings.id = bookings.listing_id 
    AND listings.owner_id = auth.uid()
  ));

-- Allow owners to see profile names of users who booked their listings
CREATE POLICY "Owners can view booker profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      JOIN listings l ON b.listing_id = l.id
      WHERE b.user_id = profiles.id
      AND l.owner_id = auth.uid()
    )
  );