import { z } from "zod";

export const participantSchema = z.object({
  // Dados pessoais
  full_name: z.string().min(3, "Nome completo é obrigatório"),
  birth_date: z.string().min(1, "Data de nascimento é obrigatória"),
  cpf: z.string().min(14, "CPF inválido"),
  phone: z.string().min(15, "Telefone inválido"),
  email: z.string().email("Email inválido"),
  church: z.string().min(1, "Selecione uma igreja"),
  other_church: z.string().optional(),
  
  // Endereço
  zipcode: z.string().min(9, "CEP inválido"),
  street: z.string().min(1, "Rua é obrigatória"),
  number: z.string().min(1, "Número é obrigatório"),
  neighborhood: z.string().min(1, "Bairro é obrigatório"),
  city: z.string().min(1, "Cidade é obrigatória"),
  state: z.string().min(2, "Estado é obrigatório"),
  
  // Contato de emergência
  emergency_name: z.string().min(3, "Nome do contato de emergência é obrigatório"),
  emergency_relationship: z.string().min(1, "Parentesco é obrigatório"),
  emergency_phone: z.string().min(15, "Telefone de emergência inválido"),
  
  // Ficha médica
  has_health_insurance: z.boolean(),
  insurance_provider: z.string().optional(),
  insurance_card: z.string().optional(),
  blood_type: z.string().optional(),
  allergies: z.string().optional(),
  medications: z.string().optional(),
  dietary_restrictions: z.string().optional(),
  health_conditions: z.array(z.string()).optional(),
  health_conditions_other: z.string().optional(),
});

export type ParticipantFormData = z.infer<typeof participantSchema>;
