// src/components/ExportButton.tsx
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { exportParticipants, exportVisitors } from "@/lib/exportCsv";

interface ExportButtonProps {
  kind: "participants" | "visitors";
  className?: string;
}

const hasStoredSession = () => {
  try {
    return Object.keys(localStorage).some(
      (k) => k.startsWith("sb-") && k.endsWith("-auth-token")
    );
  } catch {
    return false;
  }
};

export function ExportButton({ kind, className }: ExportButtonProps) {
  const { role, loading: roleLoading } = useUserRole();
  const { toast } = useToast();
  const [exporting, setExporting] = useState(false);
  const [mightBeLoggedIn] = useState(hasStoredSession);

  const isSuperAdmin = role === "super_admin";

  const showPlaceholder = roleLoading && mightBeLoggedIn;
  if (!isSuperAdmin && !showPlaceholder) return null;

  const handleExport = async () => {
    if (!isSuperAdmin) return;
    setExporting(true);
    try {
      const total =
        kind === "participants" ? await exportParticipants() : await exportVisitors();
      toast({
        title: "Lista exportada",
        description: `${total} registro(s) baixado(s).`,
      });
    } catch (error: any) {
      toast({
        title: "Erro ao exportar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const busy = exporting || roleLoading;

  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      onClick={handleExport}
      disabled={busy}
    >
      {busy ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-2 h-4 w-4" />
      )}
      Exportar Dados
    </Button>
  );
}