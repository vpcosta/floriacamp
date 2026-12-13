import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { phoneMask } from "@/lib/masks";
import { Loader2 } from "lucide-react";

const CHURCHES = [
  "Alto da Cruz",
  "Catumbi",
  "Cajueiro 2",
  "Central",
  "Escondido",
  "Francisco Ayres",
  "Irapuá",
  "Itaueira",
  "Manguinha",
  "Nazaré do Piauí",
  "Oeiras",
  "São José do Peixe",
];

const VISIT_DAYS = [
  { key: "day_sab_14", label: "SÁB - 06/02" },
  { key: "day_dom_15", label: "DOM - 07/02" },
  { key: "day_seg_16", label: "SEG - 08/02" },
  { key: "day_ter_17", label: "TER - 09/02" },
] as const;

export default function Visitantes() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [church, setChurch] = useState("");
  const [dietaryRestrictions, setDietaryRestrictions] = useState("");
  const [selectedDays, setSelectedDays] = useState<Record<string, boolean>>({
    day_sab_14: false,
    day_dom_15: false,
    day_seg_16: false,
    day_ter_17: false,
  });

  const toggleDay = (key: string) => {
    setSelectedDays((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasAtLeastOneDay = Object.values(selectedDays).some(Boolean);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || fullName.trim().length < 3) {
      toast({
        title: "Nome é obrigatório",
        description: "Informe o nome completo.",
        variant: "destructive",
      });
      return;
    }
    if (phone.replace(/\D/g, "").length < 11) {
      toast({
        title: "Telefone inválido",
        description: "Informe um telefone válido.",
        variant: "destructive",
      });
      return;
    }
    if (!church) {
      toast({
        title: "Igreja obrigatória",
        description: "Selecione uma igreja.",
        variant: "destructive",
      });
      return;
    }
    if (!hasAtLeastOneDay) {
      toast({
        title: "Selecione ao menos um dia",
        description: "Marque pelo menos um dia de visita.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from("visitors").insert([
        {
          full_name: fullName.trim(),
          phone,
          church,
          dietary_restrictions: dietaryRestrictions.trim() || null,
          ...selectedDays,
        },
      ]);

      if (error) throw error;

      toast({
        title: "Visitante registrado!",
        description: "Cadastro realizado com sucesso.",
      });
      navigate("/confirmacao");
      window.scrollTo(0, 0);
    } catch (error: any) {
      toast({
        title: "Erro ao salvar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-primary">
            Cadastro de Visitantes
          </CardTitle>
          <CardDescription>
            Preencha os dados do visitante e selecione os dias de visita
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-6">
            {/* Dados do visitante */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Nome Completo *</Label>
                <Input
                  id="full_name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nome completo do visitante"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Celular *</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(phoneMask(e.target.value))}
                  placeholder="(00) 0 0000-0000"
                  maxLength={16}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="church">Igreja *</Label>
                <Select value={church} onValueChange={setChurch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a igreja" />
                  </SelectTrigger>
                  <SelectContent>
                    {CHURCHES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dietary_restrictions">
                  Restrição Alimentar
                </Label>
                <Textarea
                  id="dietary_restrictions"
                  value={dietaryRestrictions}
                  onChange={(e) => setDietaryRestrictions(e.target.value)}
                  placeholder="Informe restrições alimentares, se houver"
                  rows={2}
                />
              </div>
            </div>

            {/* Dias de visita */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">
                Dias de Visita *
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {VISIT_DAYS.map((day) => (
                  <label
                    key={day.key}
                    className="flex items-center gap-3 p-3 rounded-lg border border-input hover:bg-muted/50 cursor-pointer transition-colors"
                  >
                    <Checkbox
                      checked={selectedDays[day.key]}
                      onCheckedChange={() => toggleDay(day.key)}
                    />
                    <span className="text-sm font-medium">{day.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              className="w-full md:text-md"
              size="lg"
              disabled={loading}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reservar Dias
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
