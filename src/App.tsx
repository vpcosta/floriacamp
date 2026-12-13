// App.tsx - Versão otimizada com verificação global
import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { Layout } from "@/components/Layout";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import Cadastro from "./pages/Cadastro";
import NotFound from "./pages/NotFound";
import Confirmacao from "./pages/Confirmacao";
import Dashboard from "./pages/Dashboard";
import Visitantes from "./pages/Visitantes";
import ListaVisitantes from "./pages/ListaVisitantes";
import Checkin from "./pages/Checkin";

const queryClient = new QueryClient();

// Componente de proteção inline
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (mounted) {
        setSession(session);
        setChecking(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        setChecking(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // CRÍTICO: Não renderiza nada durante verificação
  if (checking) {
    return null;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Componente que redireciona se já estiver logado
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (mounted) {
        setSession(session);
        setChecking(false);
      }
    };

    checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        setChecking(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // CRÍTICO: Não renderiza nada durante verificação
  if (checking) {
    return null;
  }

  if (session) {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/cadastro" replace />} />

          {/* Rota SEM Layout - Login com verificação */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          {/* Rotas COM Layout e Proteção */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <Layout showAuth={true}>
                  <Admin />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Layout showAuth={true}>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/visitantes"
            element={
              <ProtectedRoute>
                <Layout showAuth={true}>
                  <ListaVisitantes />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/checkin"
            element={
              <ProtectedRoute>
                <Layout showAuth={true}>
                  <Checkin />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/cadastro"
            element={
              <Layout showAuth={false}>
                <Cadastro />
              </Layout>
            }
          />

          <Route
            path="/visita"
            element={
              <Layout showAuth={false}>
                <Visitantes />
              </Layout>
            }
          />

          <Route path="*" element={<NotFound />} />

          <Route path="/confirmacao" element={<Confirmacao />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
