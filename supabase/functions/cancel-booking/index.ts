import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // User client to verify ownership
    const supabaseUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    });
    
    // Service client to bypass RLS for slot restoration
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      console.error('Auth error:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { booking_id } = await req.json();
    console.log('Cancel request for booking:', booking_id, 'by user:', user.id);

    if (!booking_id) {
      return new Response(
        JSON.stringify({ error: 'Booking ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch booking and verify ownership
    const { data: booking, error: bookingError } = await supabaseUser
      .from('bookings')
      .select('id, listing_id, status, start_time, user_id')
      .eq('id', booking_id)
      .maybeSingle();

    if (bookingError || !booking) {
      console.error('Booking fetch error:', bookingError);
      return new Response(
        JSON.stringify({ error: 'Booking not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (booking.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'You can only cancel your own bookings' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (booking.status === 'cancelled') {
      return new Response(
        JSON.stringify({ error: 'Booking is already cancelled' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (booking.status === 'completed') {
      return new Response(
        JSON.stringify({ error: 'Cannot cancel a completed booking' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Update booking status to cancelled
    const { error: updateError } = await supabaseUser
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', booking_id);

    if (updateError) {
      console.error('Update error:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to cancel booking' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Restore available slot using admin client
    const { error: slotError } = await supabaseAdmin.rpc('restore_parking_slot', {
      p_listing_id: booking.listing_id
    });

    // If RPC doesn't exist, do direct update
    if (slotError) {
      console.log('RPC not found, using direct update');
      const { data: listing } = await supabaseAdmin
        .from('listings')
        .select('available_slots, total_slots')
        .eq('id', booking.listing_id)
        .single();
      
      if (listing && listing.available_slots < listing.total_slots) {
        await supabaseAdmin
          .from('listings')
          .update({ available_slots: listing.available_slots + 1 })
          .eq('id', booking.listing_id);
      }
    }

    console.log('Booking cancelled successfully:', booking_id);

    return new Response(
      JSON.stringify({ success: true, message: 'Booking cancelled successfully' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Cancel booking error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
