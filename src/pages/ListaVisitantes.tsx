import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { Users, Trash2, Church } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useNavigate } from "react-router-dom";
import { ExportButton } from "@/components/ExportButton";

interface Visitor {
  id: string;
  full_name: string;
  phone: string;
  church: string;
  dietary_restrictions: string | null;
  day_sab_14: boolean;
  day_dom_15: boolean;
  day_seg_16: boolean;
  day_ter_17: boolean;
  created_at: string | null;
}

const DAY_LABELS = [
  { key: "day_sab_14", label: "SÁB - 14/02" },
  { key: "day_dom_15", label: "DOM - 15/02" },
  { key: "day_seg_16", label: "SEG - 16/02" },
  { key: "day_ter_17", label: "TER - 17/02" },
] as const;

export default function ListaVisitantes() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [filteredVisitors, setFilteredVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { toast } = useToast();
  const { role, church, loading: roleLoading } = useUserRole();

  const navigate = useNavigate();

  const isSuperAdmin = role === "super_admin";
  const isChurchAdmin = role === "church_admin";

  useEffect(() => {
    if (!roleLoading) {
      loadVisitors();
    }
  }, [roleLoading, role, church]);

  useEffect(() => {
    filterVisitors();
  }, [visitors, searchTerm]);

  const loadVisitors = async () => {
    try {
      let query = supabase.from("visitors").select("*");

      if (isChurchAdmin && church) {
        query = query.eq("church", church);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) throw error;
      setVisitors(data || []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar visitantes",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterVisitors = () => {
    let filtered = visitors;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (v) =>
          v.full_name.toLowerCase().includes(term) ||
          v.church.toLowerCase().includes(term),
      );
    }
    setFilteredVisitors(filtered);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const { error } = await supabase
        .from("visitors")
        .delete()
        .eq("id", deleteId);
      if (error) throw error;
      toast({
        title: "Visitante excluído",
        description: "Registro removido com sucesso.",
      });
      loadVisitors();
    } catch (error: any) {
      toast({
        title: "Erro ao excluir",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setDeleteId(null);
    }
  };

  // Stats por dia
  const dayStats = DAY_LABELS.map((d) => ({
    label: d.label,
    count: visitors.filter((v) => v[d.key]).length,
  }));

  if (loading || roleLoading) {
    return (
      <Layout showAuth={true}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </Layout>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-3 sm:items-center justify-start sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            Lista de Visitantes
          </h2>
          <p className="text-muted-foreground">
            Controle de visitantes por dia
          </p>
        </div>

        <div className="flex w-full md:w-auto flex-col sm:flex-row gap-2">
          <Button
            className="flex w-full bg-primary hover:bg-blue-900 text-white"
            variant="outline"
            onClick={() => navigate("/admin")}
          >
            Painel de Acampantes
          </Button>

          {isSuperAdmin && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                className="flex w-full bg-secondary hover:bg-yellow-600 text-white"
                variant="outline"
                onClick={() => navigate("/dashboard")}
              >
                Gráficos Indicativos
              </Button>
    
              <ExportButton kind="visitors" className="flex w-full bg-emerald-500 text-white" />
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">
              Total
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {visitors.length}
            </div>
          </CardContent>
        </Card>
        {dayStats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs md:text-sm font-medium">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold">{stat.count}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base md:text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            placeholder="Buscar por nome ou igreja..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base md:text-lg">
            Lista de Visitantes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs md:text-sm">Nome</TableHead>
                  <TableHead className="hidden md:table-cell text-xs md:text-sm">
                    Igreja
                  </TableHead>
                  <TableHead className="hidden md:table-cell text-xs md:text-sm">
                    Telefone
                  </TableHead>
                  {DAY_LABELS.map((d) => (
                    <TableHead
                      key={d.key}
                      className="text-center text-xs md:text-sm whitespace-nowrap"
                    >
                      {d.label}
                    </TableHead>
                  ))}
                  {isSuperAdmin && (
                    <TableHead className="text-right text-xs md:text-sm">
                      Ações
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVisitors.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isSuperAdmin ? 8 : 7}
                      className="text-center text-muted-foreground"
                    >
                      Nenhum visitante encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredVisitors.map((visitor) => (
                    <TableRow key={visitor.id}>
                      <TableCell className="text-xs md:text-sm font-medium">
                        {visitor.full_name}
                        <span className="block md:hidden text-muted-foreground text-xs">
                          {visitor.church}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs md:text-sm">
                        {visitor.church}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs md:text-sm">
                        {visitor.phone}
                      </TableCell>
                      {DAY_LABELS.map((d) => (
                        <TableCell key={d.key} className="text-center">
                          <Checkbox checked={visitor[d.key]} disabled />
                        </TableCell>
                      ))}
                      {isSuperAdmin && (
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteId(visitor.id)}
                            className="h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este visitante? Esta ação não pode
              ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
