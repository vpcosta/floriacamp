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

const BLOOD_TYPES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Não sei",
];

const HEALTH_CONDITIONS = [
  { value: "diabetes", label: "Diabetes" },
  { value: "hypertension", label: "Hipertensão" },
  { value: "other", label: "Outros" },
];

export default function Visitantes() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [church, setChurch] = useState("");
  const [dietaryRestrictions, setDietaryRestrictions] = useState("");
  const [insuranceProvider, setInsuranceProvider] = useState("");
  const [insuranceCard, setInsuranceCard] = useState("");
  const [bloodType, setBloodType] = useState("");
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  const [healthConditionsOther, setHealthConditionsOther] = useState("");
  const [allergies, setAllergies] = useState("");
  const [medications, setMedications] = useState("");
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

  const showOtherCondition = healthConditions.includes("other");

  const toggleCondition = (value: string, checked: boolean) => {
    setHealthConditions((prev) =>
      checked ? [...prev, value] : prev.filter((c) => c !== value),
    );
    if (value === "other" && !checked) setHealthConditionsOther("");
  };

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
    if (!insuranceProvider.trim()) {
      toast({
        title: "Plano de saúde obrigatório",
        description: "Informe o plano de saúde (ou SUS).",
        variant: "destructive",
      });
      return;
    }
    if (!insuranceCard.trim()) {
      toast({
        title: "Número do cartão obrigatório",
        description: "Informe o número do cartão.",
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
          insurance_provider: insuranceProvider.trim(),
          insurance_card: insuranceCard.trim(),
          blood_type: bloodType || null,
          health_conditions:
            healthConditions.length > 0 ? healthConditions : null,
          health_conditions_other: showOtherCondition
            ? healthConditionsOther.trim() || null
            : null,
          allergies: allergies.trim() || null,
          medications: medications.trim() || null,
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
            </div>

            {/* Ficha médica */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">
                Ficha Médica
              </h3>

              <div className="space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="insurance_provider">Plano de Saúde *</Label>
                    <Input
                      id="insurance_provider"
                      value={insuranceProvider}
                      onChange={(e) => setInsuranceProvider(e.target.value)}
                      placeholder="Nome do plano (ou SUS)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="insurance_card">Número do Cartão *</Label>
                    <Input
                      id="insurance_card"
                      value={insuranceCard}
                      onChange={(e) => setInsuranceCard(e.target.value)}
                      placeholder="Número do cartão"
                    />
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Se não tiver plano particular, adicione SUS e o número do
                  cartão.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="blood_type">Tipo Sanguíneo</Label>
                <Select value={bloodType} onValueChange={setBloodType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo sanguíneo" />
                  </SelectTrigger>
                  <SelectContent>
                    {BLOOD_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Condições de Saúde</Label>
                <div className="space-y-2">
                  {HEALTH_CONDITIONS.map((c) => (
                    <label
                      key={c.value}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Checkbox
                        checked={healthConditions.includes(c.value)}
                        onCheckedChange={(checked) =>
                          toggleCondition(c.value, checked === true)
                        }
                      />
                      <span className="text-sm">{c.label}</span>
                    </label>
                  ))}
                </div>
                {showOtherCondition && (
                  <div className="pl-6">
                    <Input
                      value={healthConditionsOther}
                      onChange={(e) => setHealthConditionsOther(e.target.value)}
                      placeholder="Especifique outras condições"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="allergies">Alergias</Label>
                <Textarea
                  id="allergies"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="Descreva as alergias (se houver)"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="medications">Uso de Medicamentos</Label>
                <Textarea
                  id="medications"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  placeholder="Liste os medicamentos em uso (se houver)"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dietary_restrictions">
                  Restrições Alimentares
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
