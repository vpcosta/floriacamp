import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Copy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

const Confirmacao = () => {
  const navigate = useNavigate();
  const pixKey = "vpcostaiasd@gmail.com";
  const pixName = "Verlan Pereira da Costa";

  const copyPixKey = () => {
    navigator.clipboard.writeText(pixKey);
    toast({
      title: "Chave PIX copiada!",
      description: "A chave foi copiada para a área de transferência.",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 via-background to-secondary/10 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl border-primary/20">
        <CardContent className="pt-8 pb-6 px-6 text-center space-y-6">
          {/* Success Icon */}
          <div className="flex justify-center">
            <CheckCircle className="w-16 h-16 text-green-500" />
          </div>

          {/* Thank you message */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-primary">
              Inscrição Realizada!
            </h1>
            <p className="text-muted-foreground">
              Obrigado por se inscrever! Para confirmar sua participação,
              realize o pagamento via PIX
            </p>
          </div>

          {/* Payment Section */}
          <div className="space-y-4 pt-4">
            <h2 className="text-xl font-semibold text-foreground">
              Faça o pagamento pelo PIX e envie o comprovante para seu diretor
              jovem
            </h2>

            {/* QR Code placeholder - user should replace with actual QR code image */}
            <div className="flex justify-center">
              <div className="w-48 h-48 bg-white p-2 rounded-lg shadow-md border">
                <img
                  src="/qrcode-pix.png"
                  alt="QR Code PIX"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = "none";
                    target.parentElement!.innerHTML = `
                      <div class="w-full h-full flex items-center justify-center bg-muted rounded text-muted-foreground text-sm text-center p-4">
                        QR Code PIX<br/>(adicione a imagem em public/qrcode-pix.png)
                      </div>
                    `;
                  }}
                />
              </div>
            </div>

            {/* PIX Key */}
            <div className="bg-muted/50 rounded-lg p-4 space-y-2">
              <p className="text-sm text-muted-foreground">
                Chave PIX (E-mail):
              </p>
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-lg font-semibold text-foreground">
                  {pixKey}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={copyPixKey}
                  className="h-8 w-8"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{pixName}</span>
                <br />
                <span className="font-medium text-foreground">
                  Mercado Pago
                </span>
              </p>
            </div>

            <div className="bg-blue-500 hover:bg-blue-600 justify-center text-white font-semibold rounded-md py-3 flex w-full">
              Peça o link para pagar com cartão
            </div>
          </div>

          <h4 className="text-slate-400">
            ---------------- OU ----------------
          </h4>

          {/* Add another registration button */}
          <div className="pt-2 py-3">
            <Button
              onClick={() => navigate("/cadastro")}
              variant="outline"
              className="w-full bg-primary hover:bg-blue-900 text-white"
            >
              Adicionar outra inscrição
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Confirmacao;
