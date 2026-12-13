import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar, Church, User, FileText, Phone, ExternalLink, Divide } from "lucide-react";
import { useState } from "react";
import { useUserRole } from "@/hooks/useUserRole";

interface Participant {
  id: string;
  full_name: string;
  church: string;
  birth_date: string;
  cpf: string;
  email: string;
  phone: string;
  payment_proof_url: string | null;
  status: string;
}

interface TreasurerConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participant: Participant | null;
  onConfirm: (participantId: string) => void;
  onReject: (participantId: string) => void;
  onUploadProof?: () => void;
}

export function TreasurerConfirmDialog({
  open,
  onOpenChange,
  participant,
  onConfirm,
  onReject,
  onUploadProof,
}: TreasurerConfirmDialogProps) {
  const [imageError, setImageError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const { role, church, loading: roleLoading } = useUserRole();

  if (!participant) return null;

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  // Função para obter a URL pública do Supabase
  const getPublicUrl = (path: string | null) => {
    if (!path) return null;

    // Se já for uma URL completa, retorna ela mesma
    if (path.startsWith('http')) return path;

    // Caso contrário, constrói a URL pública do Supabase
    // Substitua pelos seus valores do Supabase
    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const BUCKET_NAME = 'payment-proofs'; // Nome do seu bucket

    return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${path}`;
  };

  const imageUrl = getPublicUrl(participant.payment_proof_url);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="z-[9999] max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl">Confirmar Pagamento</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Informações do Participante */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Nome Completo</p>
                  <p className="font-medium">{participant.full_name.toUpperCase()}</p>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <Church className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Igreja</p>
                    <p className="text-sm font-medium">{participant.church}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Idade</p>
                    <p className="text-sm font-medium">
                      {calculateAge(participant.birth_date)} anos
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">CPF</p>
                    <p className="text-sm font-medium">{participant.cpf}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Telefone</p>
                    <p className="text-sm font-medium">{participant.phone}</p>
                  </div>
                </div>
              </div>

              <Separator />
            </div>

            {/* Comprovante de Pagamento */}
            {imageUrl && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Comprovante de Pagamento</p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(imageUrl, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Abrir Arquivo
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg overflow-hidden bg-gray-50">
                  {!imageError ? (
                    <img
                      src={imageUrl}
                      alt="Comprovante de Pagamento"
                      className="w-full h-auto max-h-96 object-contain"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-8 text-center">
                      <FileText className="w-12 h-12 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-500">Não foi possível carregar a imagem</p>
                      <Button
                        variant="link"
                        size="sm"
                        onClick={() => window.open(imageUrl, '_blank')}
                        className="mt-2"
                      >
                        Tentar abrir em nova aba
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!imageUrl && (
              <div className="border rounded-lg p-8 text-center bg-gray-50">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">Nenhum comprovante anexado</p>
              </div>
            )}
          </div>

          <DialogFooter className="flex gap-2">
            {onUploadProof && !participant.payment_proof_url && (
              <Button
                variant="secondary"
                onClick={() => {
                  onUploadProof();
                  onOpenChange(false);
                }}
              >
                Anexar Comprovante
              </Button>
            )}
            {(participant.status === "Confirmado" || role === "church_admin") ? (
              <DialogClose asChild>
                <Button
                  variant="outline"
                  className="hover:bg-gray-100 hover:text-gray-800"
                >
                  Fechar
                </Button>
              </DialogClose>
            ) : (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    onReject(participant.id);
                    onOpenChange(false);
                  }}
                  className="hover:bg-gray-100 hover:text-gray-800"
                >
                  Recusar
                </Button>
                <Button
                  onClick={() => {
                    onConfirm(participant.id);
                    onOpenChange(false);
                  }}
                >
                  Confirmar Pagamento
                </Button>
              </div>)}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de tela cheia para a imagem */}
      {isFullscreen && imageUrl && (
        <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
          <DialogContent className="max-w-[95vw] max-h-[95vh] p-0">
            <div className="relative w-full h-full">
              <img
                src={imageUrl}
                alt="Comprovante de Pagamento - Tela Cheia"
                className="w-full h-full object-contain"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsFullscreen(false)}
                className="absolute top-4 right-4"
              >
                Fechar
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}