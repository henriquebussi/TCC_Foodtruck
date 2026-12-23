import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verificarStatusPagamento } from "../Services/api";

export default function CompraCerta() {
  const [params] = useSearchParams();
  const ref = params.get("ref");
  const [mensagem, setMensagem] = useState("Consultando pagamento…");
  useEffect(() => {
    let timer;
    let ativo = true;
    async function consultar(tentativa) {
      try {
        if (!ref) throw new Error();
        const { status } = await verificarStatusPagamento(ref);
        if (!ativo) return;
        if (status === "aguardando pagamento") {
          setMensagem("Aguardando confirmação do Mercado Pago. Confira novamente em instantes.");
          if (tentativa < 10) timer = setTimeout(() => consultar(tentativa + 1), 3000);
        } else if (status === "cancelado") {
          setMensagem("Pedido cancelado.");
        } else {
          const checkout = JSON.parse(sessionStorage.getItem("checkout"));
          if (checkout?.ref === ref && checkout.itens === localStorage.getItem("carrinho")) {
            localStorage.removeItem("carrinho");
            sessionStorage.removeItem("checkout");
          }
          setMensagem("Pagamento aprovado! Pedido " + status + ".");
        }
      } catch {
        setMensagem("Não foi possível confirmar o pagamento.");
      }
    }
    consultar(0);
    return () => {
      ativo = false;
      clearTimeout(timer);
    };
  }, [ref]);
  return (
    <main className="retorno">
      <h1>{mensagem}</h1>
      <Link to="/">Voltar ao cardápio</Link>
    </main>
  );
}
