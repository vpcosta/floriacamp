-- Add blood_type column to participants table
ALTER TABLE public.participants
ADD COLUMN blood_type text;

COMMENT ON COLUMN public.participants.blood_type IS 'Tipo sanguíneo do participante (A+, A-, B+, B-, AB+, AB-, O+, O-)';