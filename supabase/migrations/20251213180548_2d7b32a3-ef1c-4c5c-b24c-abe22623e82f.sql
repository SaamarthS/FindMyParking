-- Create govt-ids storage bucket (private - not public)
INSERT INTO storage.buckets (id, name, public)
VALUES ('govt-ids', 'govt-ids', false)
ON CONFLICT (id) DO NOTHING;

-- Allow users to upload their own govt ID
CREATE POLICY "Users can upload own govt id"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'govt-ids' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to view their own govt ID
CREATE POLICY "Users can view own govt id"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'govt-ids' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own govt ID
CREATE POLICY "Users can update own govt id"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'govt-ids' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own govt ID
CREATE POLICY "Users can delete own govt id"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'govt-ids' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);