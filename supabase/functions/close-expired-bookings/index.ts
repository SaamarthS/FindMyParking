import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting expired bookings cleanup...');

    // Use service role to bypass RLS
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const now = new Date().toISOString();

    // Find all active/confirmed bookings where end_time has passed
    const { data: expiredBookings, error: fetchError } = await adminClient
      .from('bookings')
      .select('id, listing_id, status')
      .in('status', ['confirmed', 'active'])
      .lt('end_time', now);

    if (fetchError) {
      console.error('Error fetching expired bookings:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch expired bookings' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!expiredBookings || expiredBookings.length === 0) {
      console.log('No expired bookings found');
      return new Response(
        JSON.stringify({ success: true, message: 'No expired bookings to close', count: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${expiredBookings.length} expired bookings to close`);

    // Group bookings by listing_id to batch slot updates
    const listingSlotUpdates: Record<string, number> = {};
    const bookingIds: string[] = [];

    for (const booking of expiredBookings) {
      bookingIds.push(booking.id);
      listingSlotUpdates[booking.listing_id] = (listingSlotUpdates[booking.listing_id] || 0) + 1;
    }

    // Update all expired bookings to 'completed' status
    const { error: updateBookingsError } = await adminClient
      .from('bookings')
      .update({ status: 'completed', updated_at: now })
      .in('id', bookingIds);

    if (updateBookingsError) {
      console.error('Error updating bookings:', updateBookingsError);
      return new Response(
        JSON.stringify({ error: 'Failed to update bookings' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Updated ${bookingIds.length} bookings to completed status`);

    // Restore available slots for each affected listing
    for (const [listingId, slotsToRestore] of Object.entries(listingSlotUpdates)) {
      // Get current available slots
      const { data: listing, error: listingError } = await adminClient
        .from('listings')
        .select('available_slots, total_slots')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        console.error(`Error fetching listing ${listingId}:`, listingError);
        continue;
      }

      // Restore slots (cap at total_slots)
      const newAvailableSlots = Math.min(listing.available_slots + slotsToRestore, listing.total_slots);

      const { error: updateListingError } = await adminClient
        .from('listings')
        .update({ available_slots: newAvailableSlots, updated_at: now })
        .eq('id', listingId);

      if (updateListingError) {
        console.error(`Error updating listing ${listingId}:`, updateListingError);
      } else {
        console.log(`Restored ${slotsToRestore} slots for listing ${listingId} (now ${newAvailableSlots})`);
      }
    }

    console.log('Expired bookings cleanup completed successfully');

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Closed ${bookingIds.length} expired bookings`,
        count: bookingIds.length,
        listings_updated: Object.keys(listingSlotUpdates).length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
