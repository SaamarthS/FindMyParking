-- Fix 1: Add UPDATE/DELETE protection to user_roles table
-- Deny all updates to user_roles (roles should be immutable)
CREATE POLICY "Deny role updates" ON user_roles
FOR UPDATE USING (false);

CREATE POLICY "Deny role deletes" ON user_roles
FOR DELETE USING (false);

-- Fix 2: Create a SECURITY DEFINER function to grant owner role
-- This validates that user exists and is authenticated before granting owner role
-- Also stores owner details in same transaction
CREATE OR REPLACE FUNCTION public.grant_owner_role(
  p_business_name text,
  p_upi_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_existing_role boolean;
BEGIN
  -- Get the current authenticated user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;
  
  -- Check if user already has owner role
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = v_user_id AND role = 'owner'
  ) INTO v_existing_role;
  
  IF v_existing_role THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already an owner');
  END IF;
  
  -- Validate inputs
  IF p_business_name IS NULL OR length(trim(p_business_name)) < 2 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Business name is required (min 2 characters)');
  END IF;
  
  IF p_upi_id IS NULL OR length(trim(p_upi_id)) < 3 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Valid UPI ID is required');
  END IF;
  
  -- Insert owner role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'owner');
  
  -- Insert owner details
  INSERT INTO public.owner_details (user_id, business_name, upi_id)
  VALUES (v_user_id, trim(p_business_name), trim(p_upi_id));
  
  RETURN jsonb_build_object('success', true);
EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'error', 'Owner role or details already exist');
  WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- Remove the INSERT policy that allows users to insert their own roles directly
-- This prevents self-assignment of owner role
DROP POLICY IF EXISTS "Users can insert own roles" ON user_roles;