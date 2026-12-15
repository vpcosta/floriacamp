import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { PaymentProofDialog } from "@/components/PaymentProofDialog";
import { TreasurerConfirmDialog } from "@/components/TreasurerConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import {
  Upload,
  Edit,
  Trash2,
  Users,
  Church,
  UserCheck,
  Eye,
} from "lucide-react";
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
import { ExportButton } from "@/components/ExportButton";

interface Participant {
  id: string;
  full_name: string;
  church: string;
  status: string;
  email: string;
  phone: string;
  birth_date: string;
  cpf: string;
  payment_proof_url: string | null;
  confirmed_at: string | null;
}

export default function Admin() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [filteredParticipants, setFilteredParticipants] = useState<
    Participant[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [uploadParticipant, setUploadParticipant] =
    useState<Participant | null>(null);
  const [viewParticipant, setViewParticipant] = useState<Participant | null>(
    null,
  );
  const navigate = useNavigate();
  const { toast } = useToast();
  const { role, church, loading: roleLoading } = useUserRole();

  const stats = {
    total: participants.length,
    confirmed: participants.filter((p) => p.status === "Confirmado").length,
    pending: participants.filter((p) => p.status === "Pendente").length,
    churches: new Set(participants.map((p) => p.church)).size,
  };

  const isSuperAdmin = role === "super_admin";
  const isChurchAdmin = role === "church_admin";
  const isTreasurer = role === "treasurer";

  useEffect(() => {
    if (!roleLoading) {
      loadParticipants();
    }
  }, [roleLoading, role, church]);

  useEffect(() => {
    filterParticipants();
  }, [participants, searchTerm, statusFilter]);

  const loadParticipants = async () => {
    try {
      let query = supabase.from("participants").select("*");

      // Se for church_admin, filtrar apenas pela igreja
      if (isChurchAdmin && church) {
        query = query.eq("church", church);
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) throw error;
      setParticipants(data || []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar participantes",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterParticipants = () => {
    let filtered = participants;

    // Líder só pode filtrar por nome
    if (searchTerm) {
      if (isChurchAdmin) {
        filtered = filtered.filter((p) =>
          p.full_name.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      } else {
        filtered = filtered.filter(
          (p) =>
            p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.church.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      }
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((p) => p.status === statusFilter);
    }

    setFilteredParticipants(filtered);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const { error } = await supabase
        .from("participants")
        .delete()
        .eq("id", deleteId);

      if (error) throw error;

      toast({
        title: "Participante excluído",
        description: "O registro foi removido com sucesso.",
      });

      loadParticipants();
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

  const handleConfirmPayment = async (participantId: string) => {
    try {
      const { error } = await supabase
        .from("participants")
        .update({
          status: "Confirmado",
          confirmed_at: new Date().toISOString(),
        })
        .eq("id", participantId);

      if (error) throw error;

      toast({
        title: "Pagamento confirmado",
        description: "O participante foi confirmado com sucesso.",
      });

      loadParticipants();
    } catch (error: any) {
      toast({
        title: "Erro ao confirmar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleRejectPayment = async (participantId: string) => {
    try {
      const { error } = await supabase
        .from("participants")
        .update({
          status: "Inscrito",
          payment_proof_url: null,
        })
        .eq("id", participantId);

      if (error) throw error;

      toast({
        title: "Pagamento recusado",
        description:
          "O comprovante foi rejeitado. O líder pode enviar um novo.",
      });

      loadParticipants();
    } catch (error: any) {
      toast({
        title: "Erro ao recusar",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUploadProof = async (participantId: string) => {
    try {
      const { error } = await supabase
        .from("participants")
        .update({
          status: "Pendente",
        })
        .eq("id", participantId);

      if (error) throw error;

      toast({
        title: "Comprovante anexado",
        description: "Aguardando confirmação do tesoureiro.",
      });

      loadParticipants();
    } catch (error: any) {
      toast({
        title: "Erro ao anexar comprovante",
        description: error.message,
        variant: "destructive",
      });
    }
  };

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
          <h2 className="text-2xl font-bold tracking-tight">
            {isTreasurer && "Tesouraria"}
            {isChurchAdmin && "Painel do Líder"}
            {isSuperAdmin && "Painel Administrativo"}
          </h2>
          <p className="text-muted-foreground">
            {isTreasurer && "Visualizar e confirmar pagamentos"}
            {isChurchAdmin && `Gerenciar participantes da igreja ${church}`}
            {isSuperAdmin && "Gerenciar todos os participantes"}
          </p>
        </div>

        <div className="flex w-full md:w-auto flex-col sm:flex-row gap-2">
          <Button
            className="flex w-full bg-primary hover:bg-blue-900 text-white"
            variant="outline"
            onClick={() => navigate("/visitantes")}
          >
            Painel de Visitantes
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
              
              <ExportButton kind="participants" className="flex w-full bg-emerald-500 text-white" />
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div
        className={`grid grid-cols-1 ${isSuperAdmin ? "md:grid-cols-4" : "md:grid-cols-3"} gap-4`}
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">
              Inscritos
            </CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">
              Confirmados
            </CardTitle>
            <UserCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {stats.confirmed}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">
              Pendentes
            </CardTitle>
            <Upload className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>

        {isSuperAdmin && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs md:text-sm font-medium">
                Igrejas
              </CardTitle>
              <Church className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-xl md:text-2xl font-bold">
                {stats.churches}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base md:text-lg">
            <div className="flex justify-between flex-col md:flex-row gap-2">
              Lista de Participantes
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    placeholder={
                      isChurchAdmin
                        ? "Buscar por nome..."
                        : "Buscar por nome ou igreja..."
                    }
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Filtrar por status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="Inscrito">Inscrito</SelectItem>
                      <SelectItem value="Pendente">Pendente</SelectItem>
                      <SelectItem value="Confirmado">Confirmado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs w-[40%] md:text-sm">
                    Nome
                  </TableHead>
                  {!isChurchAdmin && (
                    <TableHead className="hidden w-[20%] md:table-cell text-xs md:text-sm">
                      Igreja
                    </TableHead>
                  )}
                  <TableHead className="hidden w-[30%] md:w-[15%] md:table-cell text-xs md:text-sm">
                    Status
                  </TableHead>
                  <TableHead className="text-right w-[10%] text-center text-xs md:text-sm">
                    Ações
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredParticipants.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={isChurchAdmin ? 3 : 4}
                      className="text-center text-muted-foreground"
                    >
                      Nenhum participante encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredParticipants.map((participant) => (
                    <TableRow key={participant.id}>
                      <TableCell className="text-xs md:text-sm font-medium">
                        {participant.full_name.toUpperCase()}
                      </TableCell>
                      {!isChurchAdmin && (
                        <TableCell className="hidden md:table-cell text-xs md:text-sm">
                          {participant.church}
                        </TableCell>
                      )}
                      <TableCell className="hidden md:table-cell">
                        <Badge
                          variant={
                            participant.status === "Confirmado"
                              ? "default"
                              : participant.status === "Pendente"
                                ? "destructive"
                                : "secondary"
                          }
                          className="text-xs w-3/4 md:w-1/2 text-xs justify-center"
                        >
                          {participant.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1 md:gap-2">
                          {(isTreasurer || isSuperAdmin || isChurchAdmin) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setViewParticipant(participant)}
                              className="h-8 w-8 p-0 hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={!participant.payment_proof_url}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}

                          {(isChurchAdmin || isTreasurer || isSuperAdmin) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setUploadParticipant(participant)}
                              className="h-8 w-8 p-0 hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                              disabled={
                                participant.status === "Confirmado" ||
                                !!participant.payment_proof_url
                              }
                            >
                              <Upload className="h-4 w-4" />
                            </Button>
                          )}
                          {isSuperAdmin && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                navigate(`/cadastro?id=${participant.id}`)
                              }
                              className="h-8 w-8 p-0 hover:bg-secondary hover:text-white"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {(isChurchAdmin || isSuperAdmin) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteId(participant.id)}
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive hover:text-white"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Payment Proof Upload Dialog */}
      <PaymentProofDialog
        open={!!uploadParticipant}
        onOpenChange={(open) => !open && setUploadParticipant(null)}
        participantId={uploadParticipant?.id || ""}
        participantName={uploadParticipant?.full_name || ""}
        onConfirm={handleUploadProof}
      />

      {/* Treasurer Confirmation Dialog */}
      <TreasurerConfirmDialog
        open={!!viewParticipant}
        onOpenChange={(open) => !open && setViewParticipant(null)}
        participant={viewParticipant}
        onConfirm={handleConfirmPayment}
        onReject={handleRejectPayment}
        onUploadProof={() => {
          if (viewParticipant) {
            setUploadParticipant(viewParticipant);
            setViewParticipant(null);
          }
        }}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este participante? Esta ação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="hover:bg-gray-100 hover:text-gray-800">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive hover:bg-red-400"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
