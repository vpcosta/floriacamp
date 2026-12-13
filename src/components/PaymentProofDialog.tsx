import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload } from "lucide-react";

interface PaymentProofDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participantId: string;
  participantName: string;
  onConfirm: (participantId: string) => void;
}

export function PaymentProofDialog({
  open,
  onOpenChange,
  participantId,
  participantName,
  onConfirm,
}: PaymentProofDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // Validar tipo de arquivo
      if (!selectedFile.type.startsWith('image/')) {
        toast({
          title: "Arquivo inválido",
          description: "Por favor, selecione uma imagem (JPG, PNG, etc.)",
          variant: "destructive",
        });
        return;
      }

      // Validar tamanho (max 5MB)
      if (selectedFile.size > 5 * 1024 * 1024) {
        toast({
          title: "Arquivo muito grande",
          description: "O arquivo deve ter no máximo 5MB",
          variant: "destructive",
        });
        return;
      }

      setFile(selectedFile);
    }
  };

  const handleConfirm = async () => {
    if (!file) {
      toast({
        title: "Selecione uma imagem",
        description: "É necessário anexar o comprovante de pagamento",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    try {
      // Upload do arquivo
      const fileExt = file.name.split('.').pop();
      const fileName = `${participantId}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Obter URL pública
      const { data: { publicUrl } } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(filePath);

      // Atualizar participante com comprovante
      const { error: updateError } = await supabase
        .from('participants')
        .update({
          payment_proof_url: publicUrl,
        })
        .eq('id', participantId);

      if (updateError) throw updateError;

      toast({
        title: "Comprovante anexado!",
        description: "Aguardando confirmação do tesoureiro.",
      });

      setFile(null);
      onOpenChange(false);
      onConfirm(participantId);
    } catch (error: any) {
      toast({
        title: "Erro ao confirmar pagamento",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Anexar Comprovante</DialogTitle>
          <DialogDescription>
            Envie o comprovante de pagamento de: <br></br>{participantName.toUpperCase()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="proof">Comprovante de Pagamento</Label>
            <div className="flex items-center gap-2">
              <Input
                id="proof"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploading}
              />
              <Upload className="h-4 w-4 text-muted-foreground" />
            </div>
            {file && (
              <p className="text-sm text-muted-foreground">
                Arquivo selecionado: {file.name}
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={uploading}
            className="hover:bg-gray-100 hover:text-gray-800"
          >
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={uploading}>
            {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Enviar Comprovante
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
