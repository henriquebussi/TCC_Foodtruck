export function lerCarrinho() {
  try {
    const dados = JSON.parse(localStorage.getItem("carrinho"));
    if (Array.isArray(dados)) {
      return dados.filter(
        (item) => Number.isInteger(item?.id) && Number.isInteger(item.quantidade) && item.quantidade > 0,
      );
    }
  } catch {
    // Um carrinho antigo ou corrompido não deve bloquear o cardápio.
  }
  return [];
}

export function contarCarrinho() {
  return lerCarrinho().reduce((total, item) => total + item.quantidade, 0);
}

// Avisa a barra de navegação (contador do carrinho) sobre mudanças na mesma aba.
export function notificarCarrinho() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("carrinho:atualizado"));
}

export function adicionar(produto, quantidade, observacao) {
  const itens = lerCarrinho();
  const linha = itens.find((item) => item.id === produto.id && (item.observacao || "") === observacao);
  if (linha) {
    if (linha.quantidade + quantidade > 99) return false;
    linha.quantidade += quantidade;
  } else {
    itens.push({ ...produto, quantidade, observacao });
  }
  localStorage.setItem("carrinho", JSON.stringify(itens));
  notificarCarrinho();
  return true;
}
