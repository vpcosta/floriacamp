import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { participantSchema, ParticipantFormData } from "@/lib/validations";
import {
  cpfMask,
  phoneMask,
  cepMask,
  dateMask,
  dateToISO,
  dateFromISO,
} from "@/lib/masks";
import { fetchAddressByCep } from "@/services/viacep";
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

export default function Cadastro() {
  const [searchParams] = useSearchParams();
  const participantId = searchParams.get("id");
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [healthConditions, setHealthConditions] = useState<string[]>([]);
  const [showOtherCondition, setShowOtherCondition] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<ParticipantFormData>({
    resolver: zodResolver(participantSchema),
    defaultValues: {
      has_health_insurance: false,
    },
  });

  const watchChurch = watch("church");
  const watchZipcode = watch("zipcode");

  useEffect(() => {
    if (participantId) {
      loadParticipant();
    }
  }, [participantId]);

  useEffect(() => {
    if (watchZipcode && watchZipcode.replace(/\D/g, "").length === 8) {
      handleCepBlur();
    }
  }, [watchZipcode]);

  const loadParticipant = async () => {
    try {
      const { data, error } = await supabase
        .from("participants")
        .select("*")
        .eq("id", participantId)
        .single();

      if (error) throw error;

      if (data) {
        // Preenche só os campos que existem no formulário e troca null por "".
        // (null em campo de texto faz a validação do formulário falhar sem avisar,
        // e o "Atualizar Inscrição" parecia não fazer nada)
        const textFields = [
          "full_name",
          "cpf",
          "phone",
          "email",
          "church",
          "zipcode",
          "street",
          "number",
          "neighborhood",
          "city",
          "state",
          "emergency_name",
          "emergency_relationship",
          "emergency_phone",
          "insurance_provider",
          "insurance_card",
          "blood_type",
          "allergies",
          "medications",
          "dietary_restrictions",
          "health_conditions_other",
        ];
        textFields.forEach((key) => {
          setValue(key as any, (data as any)[key] ?? "");
        });
        if (data.birth_date) {
          // Converte YYYY-MM-DD para DD/MM/AAAA
          setValue("birth_date", dateFromISO(data.birth_date));
        }
        if (data.health_conditions) {
          setHealthConditions(data.health_conditions);
          setShowOtherCondition(data.health_conditions.includes("other"));
        }
      }
    } catch (error: any) {
      toast({
        title: "Erro ao carregar dados",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleCepBlur = async () => {
    const cep = watchZipcode?.replace(/\D/g, "");
    if (cep && cep.length === 8) {
      setLoadingCep(true);
      const address = await fetchAddressByCep(cep);
      setLoadingCep(false);

      if (address) {
        setValue("street", address.logradouro);
        setValue("neighborhood", address.bairro);
        setValue("city", address.localidade);
        setValue("state", address.uf);
      } else {
        toast({
          title: "CEP não encontrado",
          description: "Preencha o endereço manualmente.",
          variant: "destructive",
        });
      }
    }
  };

  const onSubmit = async (data: ParticipantFormData) => {
    // Plano de saúde e número do cartão são obrigatórios (quem não tem plano informa SUS)
    const missingProvider = !data.insurance_provider?.trim();
    const missingCard = !data.insurance_card?.trim();
    if (missingProvider) {
      setError("insurance_provider", {
        type: "manual",
        message: "Informe o plano de saúde (ou SUS)",
      });
    }
    if (missingCard) {
      setError("insurance_card", {
        type: "manual",
        message: "Informe o número do cartão",
      });
    }
    if (missingProvider || missingCard) {
      toast({
        title: "Ficha médica incompleta",
        description: "Informe o plano de saúde (ou SUS) e o número do cartão.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const participantData: any = {
        full_name: data.full_name,
        birth_date: dateToISO(data.birth_date),
        cpf: data.cpf,
        phone: data.phone,
        email: data.email,
        church: data.church || "",
        other_church: null,
        zipcode: data.zipcode,
        street: data.street,
        number: data.number,
        neighborhood: data.neighborhood,
        city: data.city,
        state: data.state,
        emergency_name: data.emergency_name,
        emergency_relationship: data.emergency_relationship,
        emergency_phone: data.emergency_phone,
        has_health_insurance: true, // todo participante informa plano de saúde ou SUS
        insurance_provider: data.insurance_provider || null,
        insurance_card: data.insurance_card || null,
        blood_type: data.blood_type || null,
        allergies: data.allergies || null,
        medications: data.medications || null,
        dietary_restrictions: data.dietary_restrictions || null,
        health_conditions:
          healthConditions.length > 0 ? healthConditions : null,
        health_conditions_other: showOtherCondition
          ? data.health_conditions_other
          : null,
      };

      if (participantId) {
        const { data: updated, error } = await supabase
          .from("participants")
          .update(participantData)
          .eq("id", participantId)
          .select("id");

        if (error) throw error;

        // O Supabase não dá erro quando o RLS bloqueia: apenas 0 linhas são alteradas
        if (!updated || updated.length === 0) {
          throw new Error(
            "Nenhuma linha foi atualizada. Verifique se você está logado como administrador com permissão de edição.",
          );
        }

        toast({
          title: "Inscrição atualizada!",
          description: "Os dados foram atualizados com sucesso.",
        });
      } else {
        const { error } = await supabase
          .from("participants")
          .insert([participantData]);

        if (error) throw error;

        toast({
          title: "Inscrição realizada!",
          description: "Seu cadastro foi enviado com sucesso.",
        });

        navigate("/confirmacao");
        window.scrollTo(0, 0);
        return;
      }

      // Volta para a tela anterior (lista do admin) em vez de ficar na tela de edição
      navigate(-1);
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

  // Mostra quais campos impediram o envio (antes a validação falhava sem avisar)
  const onInvalid = (errs: Record<string, any>) => {
    const details = Object.entries(errs)
      .map(([field, err]) => `${field}: ${err?.message || "valor inválido"}`)
      .join(" • ");
    toast({
      title: "Corrija os campos antes de salvar",
      description: details,
      variant: "destructive",
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <Card className="shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-primary">
            {participantId ? "Editar Inscrição" : "Formulário de Inscrição"}
          </CardTitle>
          <CardDescription>
            Preencha todos os campos para completar sua inscrição
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-8"
          >
            {/* Dados Pessoais */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">
                Dados Pessoais
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="full_name">Nome Completo *</Label>
                  <Input
                    id="full_name"
                    {...register("full_name")}
                    placeholder="Seu nome completo"
                  />
                  {errors.full_name && (
                    <p className="text-sm text-destructive">
                      {errors.full_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birth_date">Data de Nascimento *</Label>
                  <Input
                    id="birth_date"
                    type="text"
                    inputMode="numeric"
                    placeholder="DD/MM/AAAA"
                    maxLength={10}
                    {...register("birth_date")}
                    onChange={(e) => {
                      const masked = dateMask(e.target.value);
                      setValue("birth_date", masked);
                    }}
                  />
                  {errors.birth_date && (
                    <p className="text-sm text-destructive">
                      {errors.birth_date.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cpf">CPF *</Label>
                  <Input
                    id="cpf"
                    {...register("cpf")}
                    placeholder="000.000.000-00"
                    maxLength={14}
                    onChange={(e) => {
                      const masked = cpfMask(e.target.value);
                      setValue("cpf", masked);
                    }}
                  />
                  {errors.cpf && (
                    <p className="text-sm text-destructive">
                      {errors.cpf.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Celular *</Label>
                  <Input
                    id="phone"
                    {...register("phone")}
                    placeholder="(00) 0 0000-0000"
                    maxLength={16}
                    onChange={(e) => {
                      const masked = phoneMask(e.target.value);
                      setValue("phone", masked);
                    }}
                  />
                  {errors.phone && (
                    <p className="text-sm text-destructive">
                      {errors.phone.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    placeholder="seu@email.com"
                  />
                  {errors.email && (
                    <p className="text-sm text-destructive">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="church">Com qual igreja você vai? *</Label>
                  <Select
                    value={watchChurch}
                    onValueChange={(value) => setValue("church", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione sua igreja" />
                    </SelectTrigger>
                    <SelectContent>
                      {CHURCHES.map((church) => (
                        <SelectItem key={church} value={church}>
                          {church}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.church && (
                    <p className="text-sm text-destructive">
                      {errors.church.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Endereço */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">Endereço</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2 relative">
                  <Label htmlFor="zipcode">CEP *</Label>
                  <Input
                    id="zipcode"
                    {...register("zipcode")}
                    placeholder="00000-000"
                    maxLength={9}
                    onChange={(e) => {
                      const masked = cepMask(e.target.value);
                      setValue("zipcode", masked);
                    }}
                  />
                  {loadingCep && (
                    <Loader2 className="absolute right-3 top-9 h-4 w-4 animate-spin" />
                  )}
                  {errors.zipcode && (
                    <p className="text-sm text-destructive">
                      {errors.zipcode.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="street">Rua *</Label>
                  <Input
                    id="street"
                    {...register("street")}
                    placeholder="Nome da rua"
                  />
                  {errors.street && (
                    <p className="text-sm text-destructive">
                      {errors.street.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="number">Número *</Label>
                  <Input
                    id="number"
                    {...register("number")}
                    placeholder="123A"
                  />
                  {errors.number && (
                    <p className="text-sm text-destructive">
                      {errors.number.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="neighborhood">Bairro *</Label>
                  <Input
                    id="neighborhood"
                    {...register("neighborhood")}
                    placeholder="Nome do bairro"
                  />
                  {errors.neighborhood && (
                    <p className="text-sm text-destructive">
                      {errors.neighborhood.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city">Cidade *</Label>
                  <Input id="city" {...register("city")} placeholder="Cidade" />
                  {errors.city && (
                    <p className="text-sm text-destructive">
                      {errors.city.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">UF *</Label>
                  <Input
                    id="state"
                    {...register("state")}
                    placeholder="PI"
                    maxLength={2}
                  />
                  {errors.state && (
                    <p className="text-sm text-destructive">
                      {errors.state.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Contato de Emergência */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">
                Contato de Emergência
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergency_name">Nome *</Label>
                  <Input
                    id="emergency_name"
                    {...register("emergency_name")}
                    placeholder="Nome completo"
                  />
                  {errors.emergency_name && (
                    <p className="text-sm text-destructive">
                      {errors.emergency_name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergency_relationship">Parentesco *</Label>
                  <Input
                    id="emergency_relationship"
                    {...register("emergency_relationship")}
                    placeholder="Ex: Mãe, Pai, Irmão"
                  />
                  {errors.emergency_relationship && (
                    <p className="text-sm text-destructive">
                      {errors.emergency_relationship.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergency_phone">Celular *</Label>
                  <Input
                    id="emergency_phone"
                    {...register("emergency_phone")}
                    placeholder="(00) 0 0000-0000"
                    maxLength={16}
                    onChange={(e) => {
                      const masked = phoneMask(e.target.value);
                      setValue("emergency_phone", masked);
                    }}
                  />
                  {errors.emergency_phone && (
                    <p className="text-sm text-destructive">
                      {errors.emergency_phone.message}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Ficha Médica */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-secondary">
                Ficha Médica
              </h3>
              <div className="space-y-4">
                {/* Plano de Saúde */}
                <div className="space-y-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="insurance_provider">
                        Plano de Saúde *
                      </Label>
                      <Input
                        id="insurance_provider"
                        {...register("insurance_provider")}
                        placeholder="Nome do plano (ou SUS)"
                      />
                      {errors.insurance_provider && (
                        <p className="text-sm text-destructive">
                          {errors.insurance_provider.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insurance_card">Número do Cartão *</Label>
                      <Input
                        id="insurance_card"
                        {...register("insurance_card")}
                        placeholder="Número do cartão"
                      />
                      {errors.insurance_card && (
                        <p className="text-sm text-destructive">
                          {errors.insurance_card.message}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Se não tiver plano particular, adicione SUS e o número do
                    cartão.
                  </p>
                </div>

                {/* Tipo Sanguíneo */}
                <div className="space-y-2">
                  <Label htmlFor="blood_type">Tipo Sanguíneo</Label>
                  <Select
                    value={watch("blood_type") || ""}
                    onValueChange={(value) => setValue("blood_type", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione seu tipo sanguíneo" />
                    </SelectTrigger>
                    <SelectContent>
                      {BLOOD_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Condições de Saúde */}
                <div>
                  <Label className="mb-2 block">Condições de Saúde</Label>
                  <div className="space-y-2">
                    {HEALTH_CONDITIONS.map((condition) => (
                      <div
                        key={condition.value}
                        className="flex items-center space-x-2"
                      >
                        <input
                          type="checkbox"
                          id={`condition_${condition.value}`}
                          checked={healthConditions.includes(condition.value)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setHealthConditions([
                                ...healthConditions,
                                condition.value,
                              ]);
                              if (condition.value === "other") {
                                setShowOtherCondition(true);
                              }
                            } else {
                              setHealthConditions(
                                healthConditions.filter(
                                  (c) => c !== condition.value,
                                ),
                              );
                              if (condition.value === "other") {
                                setShowOtherCondition(false);
                                setValue("health_conditions_other", "");
                              }
                            }
                          }}
                          className="h-4 w-4 rounded border-input"
                        />
                        <Label
                          htmlFor={`condition_${condition.value}`}
                          className="font-normal cursor-pointer"
                        >
                          {condition.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                  {showOtherCondition && (
                    <div className="mt-3 pl-6">
                      <Input
                        {...register("health_conditions_other")}
                        placeholder="Especifique outras condições"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="allergies">Alergias</Label>
                  <Textarea
                    id="allergies"
                    {...register("allergies")}
                    placeholder="Descreva suas alergias (se houver)"
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="medications">Uso de Medicamentos</Label>
                  <Textarea
                    id="medications"
                    {...register("medications")}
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
                    {...register("dietary_restrictions")}
                    placeholder="Descreva suas restrições alimentares (se houver)"
                    rows={2}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-4">
              <Button
                type="submit"
                size="lg"
                className="w-full md:w-auto min-w-[200px]"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : participantId ? (
                  "Atualizar Inscrição"
                ) : (
                  "Enviar Inscrição"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
