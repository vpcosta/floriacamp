-- Remover políticas antigas de update e delete
DROP POLICY IF EXISTS "Allow authenticated users to update" ON participants;
DROP POLICY IF EXISTS "Allow authenticated users to delete" ON participants;

-- Tesoureiro pode ver todos os participantes
CREATE POLICY "Treasurers can view all participants"
ON participants
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'treasurer'));

-- Tesoureiro pode atualizar status de confirmação
CREATE POLICY "Treasurers can confirm participants"
ON participants
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'treasurer'))
WITH CHECK (has_role(auth.uid(), 'treasurer'));

-- Church admin pode atualizar apenas da sua igreja
CREATE POLICY "Church admins can update their church participants"
ON participants
FOR UPDATE
TO authenticated
USING (has_church_role(auth.uid(), church))
WITH CHECK (has_church_role(auth.uid(), church));

-- Super admin pode atualizar tudo
CREATE POLICY "Super admins can update all participants"
ON participants
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'super_admin'))
WITH CHECK (has_role(auth.uid(), 'super_admin'));

-- Church admin pode deletar apenas da sua igreja
CREATE POLICY "Church admins can delete their church participants"
ON participants
FOR DELETE
TO authenticated
USING (has_church_role(auth.uid(), church));

-- Super admin pode deletar tudo
CREATE POLICY "Super admins can delete all participants"
ON participants
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'super_admin'));