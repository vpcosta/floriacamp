-- 1. Adicionar colunas para condições médicas na tabela participants
ALTER TABLE public.participants
ADD COLUMN health_conditions text[],
ADD COLUMN health_conditions_other text,
ADD COLUMN payment_proof_url text;

-- 2. Criar bucket para armazenar comprovantes de pagamento
INSERT INTO storage.buckets (id, name, public)
VALUES ('payment-proofs', 'payment-proofs', false)
ON CONFLICT (id) DO NOTHING;

-- 3. Criar políticas de acesso ao bucket payment-proofs
CREATE POLICY "Authenticated users can upload payment proofs"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'payment-proofs');

CREATE POLICY "Authenticated users can view payment proofs"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'payment-proofs');

CREATE POLICY "Authenticated users can delete payment proofs"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'payment-proofs');

-- 4. Criar enum para roles
CREATE TYPE public.app_role AS ENUM ('super_admin', 'church_admin');

-- 5. Criar tabela user_roles
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    church text,
    created_at timestamp with time zone DEFAULT now(),
    UNIQUE (user_id, role, church)
);

-- 6. Habilitar RLS na tabela user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 7. Criar função para verificar roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 8. Criar função para verificar role de igreja específica
CREATE OR REPLACE FUNCTION public.has_church_role(_user_id uuid, _church text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'church_admin'
      AND church = _church
  )
$$;

-- 9. Criar política para super_admin ver tudo
CREATE POLICY "Super admins can view all participants"
ON public.participants
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'super_admin')
);

-- 10. Criar política para church_admin ver apenas sua igreja
CREATE POLICY "Church admins can view their church participants"
ON public.participants
FOR SELECT
TO authenticated
USING (
  public.has_church_role(auth.uid(), church)
);

-- 11. Política para user_roles - admins podem ver roles
CREATE POLICY "Super admins can manage all user roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'super_admin'))
WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());