import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";
import { Users, Church, UserCheck, Clock, AlertCircle } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from "recharts";
import { Button } from "@/components/ui/button";

interface Participant {
  id: string;
  church: string;
  status: string;
}

const STATUS_COLORS = {
  Inscrito: "hsl(var(--secondary))",
  Pendente: "#eb344c",
  Confirmado: "hsl(var(--primary))",
};

const chartConfig = {
  inscrito: { label: "Inscrito", color: "hsl(var(--secondary))" },
  pendente: { label: "Pendente", color: "#eb344c" },
  confirmado: { label: "Confirmado", color: "hsl(var(--primary))" },
  quantidade: { label: "Quantidade", color: "hsl(var(--primary))" },
};

export default function Dashboard() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { role, loading: roleLoading } = useUserRole();

  const isSuperAdmin = role === "super_admin";

  useEffect(() => {
    if (!roleLoading) {
      if (!isSuperAdmin) {
        navigate("/admin");
        return;
      }
      loadParticipants();
    }
  }, [roleLoading, role]);

  const loadParticipants = async () => {
    try {
      const { data, error } = await supabase
        .from("participants")
        .select("id, church, status");

      if (error) throw error;
      setParticipants(data || []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar dados",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: participants.length,
    confirmed: participants.filter((p) => p.status === "Confirmado").length,
    pending: participants.filter((p) => p.status === "Pendente").length,
    inscrito: participants.filter((p) => p.status === "Inscrito").length,
    churches: new Set(participants.map((p) => p.church)).size,
  };

  const churchData = participants.reduce((acc, p) => {
    const existing = acc.find((item) => item.church === p.church);
    if (existing) existing.quantidade += 1;
    else acc.push({ church: p.church, quantidade: 1 });
    return acc;
  }, [] as { church: string; quantidade: number }[]);

  churchData.sort((a, b) => b.quantidade - a.quantidade);

  const statusData = [
    {
      name: "Não Pagaram",
      value: stats.inscrito,
      percentage:
        stats.total > 0
          ? ((stats.inscrito / stats.total) * 100).toFixed(1)
          : "0",
      fill: STATUS_COLORS.Inscrito,
    },
    {
      name: "Pendente",
      value: stats.pending,
      percentage:
        stats.total > 0
          ? ((stats.pending / stats.total) * 100).toFixed(1)
          : "0",
      fill: STATUS_COLORS.Pendente,
    },
    {
      name: "Confirmado",
      value: stats.confirmed,
      percentage:
        stats.total > 0
          ? ((stats.confirmed / stats.total) * 100).toFixed(1)
          : "0",
      fill: STATUS_COLORS.Confirmado,
    },
  ];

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
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-start sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            Visão geral das inscrições do retiro
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            className="flex w-full bg-primary hover:bg-emerald-500 text-white"
            variant="outline"
            onClick={() => navigate("/visitantes")}
          >
            Painel de Visitantes
          </Button>

          <Button
            className="flex w-full bg-primary hover:bg-emerald-500 text-white"
            variant="outline"
            onClick={() => navigate("/admin")}
          >
            Painel de Acampantes
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Total</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold text-primary">{stats.total}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Pendentes</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold text-primary">
              {stats.pending}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Confirmados</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div
              className="text-xl md:text-2xl font-bold"
              style={{ color: STATUS_COLORS.Confirmado }}
            >
              {stats.confirmed}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs md:text-sm font-medium">Igrejas</CardTitle>
            <Church className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold text-primary">{stats.churches}</div>
          </CardContent>
        </Card>
      </div>


      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Quantidade por Igreja</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <BarChart data={churchData} layout="vertical" margin={{ left: 8, right: 24 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="church"
                  width={80}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(value) =>
                    value.length > 10 ? `${value.substring(0, 10)}…` : value
                  }
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="quantidade" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]}>
                  <LabelList
                    dataKey="quantidade"
                    position="right"
                    style={{ fill: "hsl(var(--foreground))", fontSize: 11 }}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Percentual por Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ percentage }) => `${percentage}%`}
                  labelLine={false}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>

            <div className="flex flex-col sm:flex-row justify-center gap-3 mt-4">
              {statusData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="text-sm text-muted-foreground">
                    {item.name}: {item.value} ({item.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
