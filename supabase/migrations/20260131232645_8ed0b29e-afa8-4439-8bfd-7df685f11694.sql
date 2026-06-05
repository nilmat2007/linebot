-- Create storage bucket for bot avatars
INSERT INTO storage.buckets (id, name, public)
VALUES ('bot-avatars', 'bot-avatars', true);

-- Allow public read access to bot avatars
CREATE POLICY "Public can view bot avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'bot-avatars');

-- Allow anyone to upload bot avatars
CREATE POLICY "Anyone can upload bot avatars"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'bot-avatars');

-- Allow anyone to update bot avatars
CREATE POLICY "Anyone can update bot avatars"
ON storage.objects FOR UPDATE
USING (bucket_id = 'bot-avatars');

-- Allow anyone to delete bot avatars
CREATE POLICY "Anyone can delete bot avatars"
ON storage.objects FOR DELETE
USING (bucket_id = 'bot-avatars');