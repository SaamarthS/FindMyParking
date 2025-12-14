-- Add availability scheduling columns to listings table

-- availability_type: 'all_days', 'weekdays_only', 'weekends_only', 'custom_days', 'specific_dates'
ALTER TABLE public.listings 
ADD COLUMN availability_type text NOT NULL DEFAULT 'all_days';

-- For custom_days mode: array of day numbers (0=Sunday, 1=Monday, ..., 6=Saturday)
ALTER TABLE public.listings 
ADD COLUMN available_days integer[] DEFAULT ARRAY[0,1,2,3,4,5,6];

-- For specific_dates mode: array of dates when parking is available
ALTER TABLE public.listings 
ADD COLUMN available_dates date[] DEFAULT NULL;