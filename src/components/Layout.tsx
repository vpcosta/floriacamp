import { ReactNode, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { LogOut } from "lucide-react";

interface LayoutProps {
  children: ReactNode;
  showAuth?: boolean;
}

export const Layout = ({ children, showAuth = false }: LayoutProps) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      await supabase.auth.getSession();
      setLoading(false);
    };

    checkSession();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  // 🔒 Enquanto carrega, NÃO renderiza header/footer
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground animate-pulse">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* HEADER */}
      <header className="fixed top-0 right-0 z-[999] w-full border-b border-border bg-primary shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src="/logo-header.png" alt="Logo FloriAcamp" width={70} />
          </div>

          <h1 className="hidden md:block text-2xl font-bold text-secondary text-center flex-1">
            Retiro Espiritual 2027
          </h1>

          {showAuth && (
            <Button variant="destructive" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
              <span className="hidden md:flex ml-2">Sair</span>
            </Button>
          )}
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 container mx-auto px-4 py-8 mt-20">
        {children}
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border bg-primary mt-auto">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-center gap-8">
            <img src="/logo-footer-1.png" alt="Logo JA" width={70} />
            <img src="/logo-footer-2.png" alt="Logo Tema 2026" width={90} />
          </div>
        </div>
      </footer>
    </div>
  );
};
