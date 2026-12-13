import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { CheckCircle, Users, Search } from "lucide-react";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const CHURCHES = [
    "Alto da Cruz", "Catumbi", "Cajueiro 2", "Central", "Escondido",
    "Francisco Ayres", "Irapuá", "Itaueira", "Manguinha",
    "Nazaré do Piauí", "Oeiras", "São José do Peixe", "Outra",
];

interface Participant {
    id: string;
    full_name: string;
    church: string;
    equipe: string | null;
    checkin: boolean;
}

export default function Checkin() {
    const [participants, setParticipants] = useState<Participant[]>([]);
    const [filteredParticipants, setFilteredParticipants] = useState<Participant[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [churchFilter, setChurchFilter] = useState("all");
    const [confirmParticipant, setConfirmParticipant] = useState<Participant | null>(null);
    const { toast } = useToast();
    const { role, church, loading: roleLoading } = useUserRole();

    const isChurchAdmin = role === "church_admin";

    useEffect(() => {
        if (!roleLoading) loadParticipants();
    }, [roleLoading, role, church]);

    useEffect(() => {
        const term = searchTerm.toLowerCase();
        setFilteredParticipants(
            participants.filter((p) => {
                const matchesSearch =
                    p.full_name.toLowerCase().includes(term) ||
                    p.church.toLowerCase().includes(term);
                const matchesChurch =
                    churchFilter === "all" || p.church === churchFilter;
                return matchesSearch && matchesChurch;
            })
        );
    }, [participants, searchTerm, churchFilter]);

    const loadParticipants = async () => {
        try {
            let query = supabase
                .from("participants")
                .select("id, full_name, church, equipe, checkin");

            if (isChurchAdmin && church) {
                query = query.eq("church", church);
            }

            const { data, error } = await query.order("full_name");
            if (error) throw error;
            setParticipants(data || []);
        } catch (error: any) {
            toast({ title: "Erro ao carregar", description: error.message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const handleCheckin = async (id: string, name?: string) => {
        try {
            const { error } = await supabase
                .from("participants")
                .update({ checkin: true })
                .eq("id", id);
            if (error) throw error;
            setParticipants((prev) =>
                prev.map((p) => (p.id === id ? { ...p, checkin: true } : p))
            );
            toast({ title: "Check-in realizado!", description: name });
            setConfirmParticipant(null);
        } catch (error: any) {
            toast({ title: "Erro no check-in", description: error.message, variant: "destructive" });
        }
    };

    const checkedIn = participants.filter((p) => p.checkin).length;
    const checkinByTeam = (team: string) =>
        participants.filter((p) => p.checkin && p.equipe?.toLowerCase() === team).length;

    if (loading || roleLoading) {
        return (
            <Layout showAuth>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <p className="text-muted-foreground">Carregando...</p>
                </div>
            </Layout>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold tracking-tight">Check-in</h2>
                <p className="text-muted-foreground">Verificação de documentação e entrada</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{participants.length}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Check-ins</CardTitle>
                        <CheckCircle className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{checkedIn}</div>
                    </CardContent>
                </Card>
                {[
                    { name: "vermelha", color: "red-500" },
                    { name: "azul", color: "blue-500" },
                    { name: "amarela", color: "yellow-500" },
                    { name: "verde", color: "green-500" },
                ].map((team) => (
                    <Card key={team.name}>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{team.name.toUpperCase()}</CardTitle>
                            <div className={`h-3 w-3 rounded-full bg-${team.color}`} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{checkinByTeam(team.name.toLowerCase())}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por nome..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        {!isChurchAdmin && (
                            <Select value={churchFilter} onValueChange={setChurchFilter}>
                                <SelectTrigger className="w-full sm:w-[200px]">
                                    <SelectValue placeholder="Todas as igrejas" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Todas as igrejas</SelectItem>
                                    {CHURCHES.map((c) => (
                                        <SelectItem key={c} value={c}>{c}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Table */}
            <Card>
                <CardContent className="pt-6">
                    <div className="rounded-md border overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="text-xs md:text-sm">Nome</TableHead>
                                    <TableHead className="hidden md:table-cell text-xs md:text-sm">Equipe</TableHead>
                                    <TableHead className="hidden md:table-cell text-xs md:text-sm">Igreja</TableHead>
                                    <TableHead className="text-right text-xs md:text-sm">Ação</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredParticipants.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                                            Nenhum participante encontrado
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredParticipants.map((p) => (
                                        <TableRow key={p.id}>
                                            <TableCell className="text-xs md:text-sm font-medium">
                                                {p.full_name}
                                                <span className="block md:hidden text-muted-foreground text-xs">
                                                    {p.equipe ? `${p.equipe} • ` : ""}{p.church}
                                                </span>
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-xs md:text-sm">
                                                {p.equipe || "—"}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell text-xs md:text-sm">
                                                {p.church}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {p.checkin ? (
                                                    <Badge variant="secondary" className="text-xs">
                                                        <CheckCircle className="h-3 w-3 mr-1" />
                                                        OK
                                                    </Badge>
                                                ) : (
                                                    <Button size="sm" onClick={() => setConfirmParticipant(p)}>
                                                        <CheckCircle className="h-4 w-4 mr-1" />
                                                        Check-in
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            {/* Confirmation Dialog */}
            <AlertDialog open={!!confirmParticipant} onOpenChange={(open) => !open && setConfirmParticipant(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Check-in</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-2 pt-2">
                                <p><strong>Nome:</strong> {confirmParticipant?.full_name}</p>
                                <p><strong>Igreja:</strong> {confirmParticipant?.church}</p>
                                <p><strong>Equipe:</strong> {confirmParticipant?.equipe || "—"}</p>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => confirmParticipant && handleCheckin(confirmParticipant.id, confirmParticipant.full_name)}>
                            Confirmar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}