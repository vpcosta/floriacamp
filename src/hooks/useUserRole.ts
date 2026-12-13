import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface UserRole {
  role: 'super_admin' | 'church_admin' | 'treasurer' | null;
  church: string | null;
}

export function useUserRole() {
  const [userRole, setUserRole] = useState<UserRole>({
    role: null,
    church: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserRole();
  }, []);

  const loadUserRole = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('user_roles')
        .select('role, church')
        .eq('user_id', user.id)
        .single();

      if (error) {
        // Usuário não tem role definida
        setUserRole({ role: null, church: null });
      } else {
        setUserRole({
          role: data.role as 'super_admin' | 'church_admin' | 'treasurer',
          church: data.church,
        });
      }
    } catch (error) {
      console.error('Erro ao carregar role:', error);
    } finally {
      setLoading(false);
    }
  };

  return { ...userRole, loading };
}
