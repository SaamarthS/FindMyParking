import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BookingRequest {
  listing_id: string;
  vehicle_id: string; // Required - must provide a vehicle
  start_time: string;
  end_time: string;
  // Local time components for operating hours validation (to handle timezone correctly)
  local_start_hour?: number;
  local_start_minute?: number;
  local_end_hour?: number;
  local_end_minute?: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with user's JWT
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    // Get the user from the JWT
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      console.error('User authentication failed:', userError);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate request body
    const body: BookingRequest = await req.json();
    console.log('Booking request received:', { ...body, user_id: user.id });

    // Validate required fields
    if (!body.listing_id || !body.start_time || !body.end_time || !body.vehicle_id) {
      console.error('Missing required fields');
      return new Response(
        JSON.stringify({ error: 'Missing required fields: listing_id, vehicle_id, start_time, end_time' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse dates and calculate duration
    const startDate = new Date(body.start_time);
    const endDate = new Date(body.end_time);
    const durationHours = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));

    // Validate end time is after start time
    if (endDate <= startDate) {
      console.error('End time must be after start time');
      return new Response(
        JSON.stringify({ error: 'End time must be after start time' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate duration (30 mins to 24 hours)
    if (durationHours < 0.5 || durationHours > 24) {
      console.error('Invalid duration:', durationHours);
      return new Response(
        JSON.stringify({ error: 'Duration must be between 30 minutes and 24 hours' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch listing data server-side to get accurate pricing and availability
    const { data: listing, error: listingError } = await supabaseClient
      .from('listings')
      .select('id, base_price_per_hour, available_slots, total_slots, is_active, availability_type, available_days, available_dates, opening_time, closing_time, is_24_hours, vehicle_types_supported')
      .eq('id', body.listing_id)
      .maybeSingle();

    if (listingError || !listing) {
      console.error('Listing not found:', listingError);
      return new Response(
        JSON.stringify({ error: 'Listing not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch vehicle data to validate type compatibility
    const { data: vehicle, error: vehicleError } = await supabaseClient
      .from('vehicles')
      .select('id, vehicle_type, user_id')
      .eq('id', body.vehicle_id)
      .maybeSingle();

    if (vehicleError || !vehicle) {
      console.error('Vehicle not found:', vehicleError);
      return new Response(
        JSON.stringify({ error: 'Vehicle not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate vehicle belongs to user
    if (vehicle.user_id !== user.id) {
      console.error('Vehicle does not belong to user');
      return new Response(
        JSON.stringify({ error: 'Invalid vehicle selection' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate vehicle type compatibility
    const vehicleTypeSupported = listing.vehicle_types_supported;
    if (vehicleTypeSupported !== 'both') {
      if (vehicleTypeSupported === 'car' && vehicle.vehicle_type !== 'car') {
        console.error('Vehicle type not supported: parking only accepts cars');
        return new Response(
          JSON.stringify({ error: 'This parking spot only accepts cars' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (vehicleTypeSupported === 'two_wheeler' && vehicle.vehicle_type !== 'two_wheeler') {
        console.error('Vehicle type not supported: parking only accepts two wheelers');
        return new Response(
          JSON.stringify({ error: 'This parking spot only accepts two wheelers' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Check if listing is active
    if (!listing.is_active) {
      console.error('Listing is not active');
      return new Response(
        JSON.stringify({ error: 'This parking spot is currently unavailable' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check availability
    if (listing.available_slots <= 0) {
      console.error('No available slots');
      return new Response(
        JSON.stringify({ error: 'No available parking slots' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate day-of-week availability
    const bookingDayOfWeek = startDate.getDay(); // 0 = Sunday, 6 = Saturday
    const isWeekend = bookingDayOfWeek === 0 || bookingDayOfWeek === 6;
    const bookingDateStr = startDate.toISOString().split('T')[0];

    switch (listing.availability_type) {
      case 'weekdays_only':
        if (isWeekend) {
          console.error('Parking not available on weekends');
          return new Response(
            JSON.stringify({ error: 'This parking spot is only available on weekdays' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        break;
      case 'weekends_only':
        if (!isWeekend) {
          console.error('Parking not available on weekdays');
          return new Response(
            JSON.stringify({ error: 'This parking spot is only available on weekends' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        break;
      case 'custom_days':
        if (listing.available_days && !listing.available_days.includes(bookingDayOfWeek)) {
          console.error('Parking not available on this day');
          return new Response(
            JSON.stringify({ error: 'This parking spot is not available on the selected day' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        break;
      case 'specific_dates':
        if (listing.available_dates && !listing.available_dates.includes(bookingDateStr)) {
          console.error('Parking not available on this date');
          return new Response(
            JSON.stringify({ error: 'This parking spot is not available on the selected date' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        break;
    }

    // Validate operating hours (if not 24 hours)
    // Use local time components from frontend to avoid timezone issues
    if (!listing.is_24_hours && listing.opening_time && listing.closing_time) {
      // Use local times sent from frontend, fallback to UTC if not provided
      const startHours = body.local_start_hour ?? startDate.getUTCHours();
      const startMinutes = body.local_start_minute ?? startDate.getUTCMinutes();
      const endHours = body.local_end_hour ?? endDate.getUTCHours();
      const endMinutes = body.local_end_minute ?? endDate.getUTCMinutes();
      
      console.log('Operating hours validation:', {
        localStart: `${startHours}:${startMinutes}`,
        localEnd: `${endHours}:${endMinutes}`,
        opening: listing.opening_time,
        closing: listing.closing_time
      });
      
      const [openHour, openMin] = listing.opening_time.split(':').map(Number);
      const [closeHour, closeMin] = listing.closing_time.split(':').map(Number);
      
      const startTimeMinutes = startHours * 60 + startMinutes;
      const endTimeMinutes = endHours * 60 + endMinutes;
      const openTimeMinutes = openHour * 60 + openMin;
      const closeTimeMinutes = closeHour * 60 + closeMin;
      
      if (startTimeMinutes < openTimeMinutes || endTimeMinutes > closeTimeMinutes) {
        console.error('Booking outside operating hours');
        return new Response(
          JSON.stringify({ error: `This parking spot is only available from ${listing.opening_time} to ${listing.closing_time}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Calculate surge pricing server-side (same algorithm as frontend)
    const occupancy = 1 - (listing.available_slots / listing.total_slots);
    const surgeMultiplier = Math.min(1 + (occupancy * 0.5), 1.5);
    
    // Calculate prices server-side
    const basePrice = listing.base_price_per_hour;
    const pricePerHour = Math.round(basePrice * surgeMultiplier);
    const totalPrice = pricePerHour * durationHours;

    console.log('Server-side pricing calculation:', {
      occupancy,
      surgeMultiplier,
      basePrice,
      pricePerHour,
      totalPrice,
      duration: durationHours
    });

    // Validate start time is in the future (with 2-minute tolerance for clock skew)
    const minStartTime = new Date(Date.now() - 2 * 60 * 1000);
    if (startDate < minStartTime) {
      console.error('Start time must be in the future');
      return new Response(
        JSON.stringify({ error: 'Start time must be in the future' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate secure check-in code
    const checkInCode = crypto.randomUUID().substring(0, 6).toUpperCase();

    // Create the booking with server-calculated prices
    const { data: booking, error: bookingError } = await supabaseClient
      .from('bookings')
      .insert({
        listing_id: body.listing_id,
        user_id: user.id,
        vehicle_id: body.vehicle_id || null,
        start_time: startDate.toISOString(),
        end_time: endDate.toISOString(),
        base_price: basePrice,
        surge_multiplier: surgeMultiplier,
        total_price: totalPrice,
        status: 'confirmed',
        payment_status: 'paid',
        check_in_code: checkInCode,
      })
      .select()
      .single();

    if (bookingError) {
      console.error('Booking creation failed:', bookingError);
      return new Response(
        JSON.stringify({ error: 'Failed to create booking', details: bookingError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Decrement available slots using service role to bypass RLS
    const adminClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { error: updateError } = await adminClient
      .from('listings')
      .update({ available_slots: listing.available_slots - 1 })
      .eq('id', body.listing_id);

    if (updateError) {
      console.error('Failed to update available slots:', updateError);
      // Booking was created but slot update failed - log but don't fail the request
    } else {
      console.log('Available slots decremented for listing:', body.listing_id);
    }

    console.log('Booking created successfully:', booking.id);

    return new Response(
      JSON.stringify({ 
        success: true, 
        booking,
        pricing: {
          base_price: basePrice,
          surge_multiplier: surgeMultiplier,
          total_price: totalPrice
        }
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
