import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Validation schema
interface ListingInput {
  title: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  totalSlots: number;
  vehicleType: "car" | "two_wheeler" | "both";
  basePricePerHour: number;
  is24Hours: boolean;
  openingTime?: string;
  closingTime?: string;
  amenities?: string[];
  rules?: string;
  availabilityType: "all_days" | "weekdays_only" | "weekends_only" | "custom_days" | "specific_dates";
  availableDays?: number[];
  availableDates?: string[];
}

const VALID_AMENITIES = ['CCTV', 'Covered', 'Security Guard', 'EV Charging', 'Washroom', 'Well Lit'];

function validateListing(data: unknown): { valid: true; data: ListingInput } | { valid: false; error: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid request body' };
  }

  const input = data as Record<string, unknown>;

  // Title validation
  if (typeof input.title !== 'string' || input.title.trim().length < 5 || input.title.trim().length > 200) {
    return { valid: false, error: 'Title must be between 5 and 200 characters' };
  }

  // Description validation (optional)
  if (input.description !== undefined && input.description !== null) {
    if (typeof input.description !== 'string' || input.description.length > 2000) {
      return { valid: false, error: 'Description must be less than 2000 characters' };
    }
  }

  // Address validation
  if (typeof input.address !== 'string' || input.address.trim().length < 5 || input.address.trim().length > 500) {
    return { valid: false, error: 'Address must be between 5 and 500 characters' };
  }

  // City validation
  if (typeof input.city !== 'string' || input.city.trim().length < 2 || input.city.trim().length > 100) {
    return { valid: false, error: 'City must be between 2 and 100 characters' };
  }

  // Latitude validation
  if (typeof input.latitude !== 'number' || input.latitude < -90 || input.latitude > 90) {
    return { valid: false, error: 'Latitude must be between -90 and 90' };
  }

  // Longitude validation
  if (typeof input.longitude !== 'number' || input.longitude < -180 || input.longitude > 180) {
    return { valid: false, error: 'Longitude must be between -180 and 180' };
  }

  // Total slots validation
  if (typeof input.totalSlots !== 'number' || !Number.isInteger(input.totalSlots) || input.totalSlots < 1 || input.totalSlots > 1000) {
    return { valid: false, error: 'Total slots must be an integer between 1 and 1000' };
  }

  // Vehicle type validation
  if (!['car', 'two_wheeler', 'both'].includes(input.vehicleType as string)) {
    return { valid: false, error: 'Vehicle type must be car, two_wheeler, or both' };
  }

  // Base price validation
  if (typeof input.basePricePerHour !== 'number' || input.basePricePerHour < 5 || input.basePricePerHour > 10000) {
    return { valid: false, error: 'Base price per hour must be between 5 and 10000' };
  }

  // 24 hours validation
  if (typeof input.is24Hours !== 'boolean') {
    return { valid: false, error: 'is24Hours must be a boolean' };
  }

  // Time validation (if not 24 hours)
  if (!input.is24Hours) {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (typeof input.openingTime !== 'string' || !timeRegex.test(input.openingTime)) {
      return { valid: false, error: 'Opening time must be in HH:MM format' };
    }
    if (typeof input.closingTime !== 'string' || !timeRegex.test(input.closingTime)) {
      return { valid: false, error: 'Closing time must be in HH:MM format' };
    }
  }

  // Amenities validation
  if (input.amenities !== undefined && input.amenities !== null) {
    if (!Array.isArray(input.amenities)) {
      return { valid: false, error: 'Amenities must be an array' };
    }
    for (const amenity of input.amenities) {
      if (typeof amenity !== 'string' || !VALID_AMENITIES.includes(amenity)) {
        return { valid: false, error: `Invalid amenity: ${amenity}` };
      }
    }
  }

  // Rules validation
  if (input.rules !== undefined && input.rules !== null) {
    if (typeof input.rules !== 'string' || input.rules.length > 1000) {
      return { valid: false, error: 'Rules must be less than 1000 characters' };
    }
  }

  // Availability type validation
  const validAvailabilityTypes = ['all_days', 'weekdays_only', 'weekends_only', 'custom_days', 'specific_dates'];
  if (!validAvailabilityTypes.includes(input.availabilityType as string)) {
    return { valid: false, error: 'Invalid availability type' };
  }

  // Available days validation (for custom_days)
  if (input.availableDays !== undefined && input.availableDays !== null) {
    if (!Array.isArray(input.availableDays)) {
      return { valid: false, error: 'Available days must be an array' };
    }
    for (const day of input.availableDays) {
      if (typeof day !== 'number' || day < 0 || day > 6) {
        return { valid: false, error: 'Available days must be numbers between 0 (Sunday) and 6 (Saturday)' };
      }
    }
  }

  // Available dates validation (for specific_dates)
  if (input.availableDates !== undefined && input.availableDates !== null) {
    if (!Array.isArray(input.availableDates)) {
      return { valid: false, error: 'Available dates must be an array' };
    }
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    for (const dateStr of input.availableDates) {
      if (typeof dateStr !== 'string' || !dateRegex.test(dateStr)) {
        return { valid: false, error: 'Available dates must be in YYYY-MM-DD format' };
      }
    }
  }

  return {
    valid: true,
    data: {
      title: input.title.trim(),
      description: input.description ? String(input.description).trim() : undefined,
      address: input.address.trim(),
      city: input.city.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      totalSlots: input.totalSlots,
      vehicleType: input.vehicleType as "car" | "two_wheeler" | "both",
      basePricePerHour: input.basePricePerHour,
      is24Hours: input.is24Hours,
      openingTime: input.openingTime as string | undefined,
      closingTime: input.closingTime as string | undefined,
      amenities: input.amenities as string[] | undefined,
      rules: input.rules ? String(input.rules).trim() : undefined,
      availabilityType: input.availabilityType as "all_days" | "weekdays_only" | "weekends_only" | "custom_days" | "specific_dates",
      availableDays: input.availableDays as number[] | undefined,
      availableDates: input.availableDates as string[] | undefined,
    }
  };
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Authorization required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the user's JWT token
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      console.error("Auth error:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Invalid or expired token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify user has owner role
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "owner")
      .single();

    if (roleError || !roleData) {
      console.error("Role check error:", roleError?.message);
      return new Response(
        JSON.stringify({ error: "Owner role required to create listings" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse and validate request body
    const body = await req.json();
    const validation = validateListing(body);

    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = validation.data;

    // Create the listing
    const { data: listing, error: insertError } = await supabase
      .from("listings")
      .insert({
        owner_id: user.id,
        title: data.title,
        description: data.description || null,
        address: data.address,
        city: data.city,
        latitude: data.latitude,
        longitude: data.longitude,
        total_slots: data.totalSlots,
        available_slots: data.totalSlots,
        vehicle_types_supported: data.vehicleType,
        base_price_per_hour: data.basePricePerHour,
        is_24_hours: data.is24Hours,
        opening_time: data.openingTime || "06:00",
        closing_time: data.closingTime || "22:00",
        amenities: data.amenities || [],
        rules: data.rules || null,
        availability_type: data.availabilityType,
        available_days: data.availableDays || [0, 1, 2, 3, 4, 5, 6],
        available_dates: data.availableDates && data.availableDates.length > 0 ? data.availableDates : null,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError.message);
      return new Response(
        JSON.stringify({ error: "Failed to create listing" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Listing created: ${listing.id} by user ${user.id}`);

    return new Response(
      JSON.stringify({ success: true, listing }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
