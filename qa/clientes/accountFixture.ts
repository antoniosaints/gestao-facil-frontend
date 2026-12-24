// Prévia local de perfil de conta; nenhuma chamada chega ao backend.
export function accountFixture(url: string, params: Record<string, any> = {}) {
  if (!url.startsWith('/lancamentos/contas/7/detalhes')) return null
  const query = new URL(url, 'http://qa.local').searchParams
  const get = (key: string) => params[key] ?? query.get(key)
  const month = new Date().toISOString().slice(0, 7)
  const rows = [
    { descricao: 'Recebimento de vendas', tipo: 'RECEITA', valor: 3200, status: 'PAGO', day: 5 },
    {
      descricao: 'Pagamento de fornecedores',
      tipo: 'DESPESA',
      valor: 1100,
      status: 'PAGO',
      day: 7,
    },
    {
      descricao: 'Contrato de manutenção',
      tipo: 'RECEITA',
      valor: 1100,
      status: 'PENDENTE',
      day: 28,
    },
    { descricao: 'Aluguel da loja', tipo: 'DESPESA', valor: 400, status: 'ATRASADO', day: 10 },
  ].map((row, index) => ({
    id: index + 1,
    numero: 1,
    valor: row.valor,
    valorPago: row.status === 'PAGO' ? row.valor : null,
    pago: row.status === 'PAGO',
    status: row.status,
    vencimento: `${month}-${String(row.day).padStart(2, '0')}T12:00:00Z`,
    dataPagamento: row.status === 'PAGO' ? `${month}-07T12:00:00Z` : null,
    lancamento: {
      id: index + 100,
      Uid: `FIN_QA${index + 1}`,
      descricao: row.descricao,
      tipo: row.tipo,
      categoria: { nome: index === 3 ? 'Despesas fixas' : 'Operacional' },
      cliente: null,
    },
  }))
  const filtered = rows.filter(
    (row) =>
      (!get('tipo') || get('tipo') === 'TODOS' || row.lancamento.tipo === get('tipo')) &&
      (!get('status') || get('status') === 'TODOS' || row.status === get('status')) &&
      (!get('inicio') || new Date(row.vencimento) >= new Date(get('inicio'))) &&
      (!get('fim') || new Date(row.vencimento) <= new Date(get('fim'))) &&
      (!get('search') ||
        row.lancamento.descricao.toLowerCase().includes(String(get('search')).toLowerCase())),
  )
  if (get('tabela'))
    return {
      data: filtered,
      total: filtered.length,
      page: 1,
      totalPages: 1,
      pagination: { total: filtered.length, page: 1, limit: 10, totalPages: 1 },
    }
  const total = (tipo: string, status?: string) =>
    filtered
      .filter(
        (row) =>
          row.lancamento.tipo === tipo &&
          (!status || (status === 'ABERTO' ? !row.pago : row.status === status)),
      )
      .reduce((sum, row) => sum + row.valor, 0)
  return {
    data: {
      conta: {
        id: 7,
        Uid: 'CTA_DEMO07',
        nome: 'Nubank Loja',
        saldoInicial: 1000,
        ignorarNosCalculos: false,
        icone: null,
      },
      periodo: { inicio: get('inicio'), fim: get('fim') },
      resumo: {
        saldoAtual: 3100,
        saldoInicial: 1000,
        saldoPrevisto: 1000 + total('RECEITA') - total('DESPESA'),
        entradasPrevistas: total('RECEITA'),
        saidasPrevistas: total('DESPESA'),
        entradasRealizadas: total('RECEITA', 'PAGO'),
        saidasRealizadas: total('DESPESA', 'PAGO'),
        pendenteReceber: total('RECEITA', 'ABERTO'),
        pendentePagar: total('DESPESA', 'ABERTO'),
        atrasadoReceber: total('RECEITA', 'ATRASADO'),
        atrasadoPagar: total('DESPESA', 'ATRASADO'),
        totalMovimentacoes: filtered.length,
        pagos: filtered.filter((row) => row.pago).length,
        pendentes: filtered.filter((row) => row.status === 'PENDENTE').length,
        atrasados: filtered.filter((row) => row.status === 'ATRASADO').length,
      },
      movimentacoes: filtered,
    },
  }
}
