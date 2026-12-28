import { financialDateKey } from '../../src/utils/financialDate'

// Dados sintéticos; o adapter da prévia bloqueia gravações.
const loans = [
  { id: 41, cliente: { id: 28, nome: 'Mariana Costa' }, principalCentavos: 100000, parcelas: [
    { vencimento: '2026-12-10T15:00:00Z', principalCentavos: 50000, jurosCentavos: 5000, recebidoCentavos: 50000, recebidoEm: '2026-12-08T15:00:00Z' },
    { vencimento: '2027-01-10T15:00:00Z', principalCentavos: 50000, jurosCentavos: 5000, recebidoCentavos: null, recebidoEm: null },
  ] },
  { id: 42, cliente: { id: 29, nome: 'João Silva' }, principalCentavos: 200000, parcelas: [
    { vencimento: '2026-12-01T15:00:00Z', principalCentavos: 100000, jurosCentavos: 10000, recebidoCentavos: null, recebidoEm: null },
    { vencimento: '2027-01-01T15:00:00Z', principalCentavos: 100000, jurosCentavos: 10000, recebidoCentavos: null, recebidoEm: null },
  ] },
  { id: 43, cliente: { id: 30, nome: 'Ana Souza' }, principalCentavos: 50000, parcelas: [
    { vencimento: '2026-12-15T15:00:00Z', principalCentavos: 50000, jurosCentavos: 5000, recebidoCentavos: 53000, recebidoEm: '2026-12-14T15:00:00Z' },
  ] },
].map(loan => ({
  ...loan, dataSaida: '2026-11-01T15:00:00Z',
  parcelas: loan.parcelas.map((p, i) => ({ ...p, id: loan.id * 10 + i + 1, numero: i + 1, descontoFixoCentavos: 0, cotacao: null })),
}))

export function emprestimoFixture(url: string, params: any = {}) {
  if (!url.startsWith('/emprestimos')) return null
  const hoje = financialDateKey()
  const summary = loans.map(loan => {
    const abertas = loan.parcelas.filter(p => !p.recebidoEm)
    return { ...loan, situacao: !abertas.length ? 'QUITADO'
      : abertas.some(p => financialDateKey(p.vencimento) < hoje) ? 'EM_ATRASO' : 'EM_ANDAMENTO' }
  })
  const filtered = summary.filter(loan => {
    const search = String(params.search ?? '').toLocaleLowerCase()
    return (!search || loan.cliente.nome.toLocaleLowerCase().includes(search) || `#${loan.id}` === search || String(loan.id) === search)
      && (!params.situacao || params.situacao === 'TODOS' || params.situacao === loan.situacao)
      && ((!params.inicioVencimento && !params.fimVencimento) || loan.parcelas.some(p => {
        const dia = financialDateKey(p.vencimento)
        return (!params.inicioVencimento || dia >= params.inicioVencimento) && (!params.fimVencimento || dia <= params.fimVencimento)
      }))
  })
  if (url === '/emprestimos/resumo') {
    const parcelas = filtered.flatMap(loan => loan.parcelas)
    const abertas = parcelas.filter(p => !p.recebidoEm)
    const vencidas = abertas.filter(p => financialDateKey(p.vencimento) < hoje)
    return { data: {
      totalEmprestadoCentavos: filtered.reduce((total, loan) => total + loan.principalCentavos, 0),
      recebidoCentavos: parcelas.reduce((total, p) => total + (p.recebidoCentavos ?? 0), 0),
      aReceberCentavos: abertas.reduce((total, p) => total + p.principalCentavos + p.jurosCentavos, 0),
      emAtrasoCentavos: vencidas.reduce((total, p) => total + p.principalCentavos + p.jurosCentavos, 0),
      emprestimos: filtered.length, parcelasRecebidas: parcelas.length - abertas.length,
      parcelasAbertas: abertas.length, parcelasVencidas: vencidas.length,
    } }
  }
  if (url === '/emprestimos') {
    const pageSize = Number(params.pageSize ?? 10), page = Number(params.page ?? 1)
    const rows = filtered.map(loan => ({
      ...loan, parcelas: loan.parcelas.length, pagas: loan.parcelas.filter(p => p.recebidoEm).length,
      totalCentavos: loan.parcelas.reduce((total, p) => total + p.principalCentavos + p.jurosCentavos, 0),
      recebidoCentavos: loan.parcelas.reduce((total, p) => total + (p.recebidoCentavos ?? 0), 0),
      proximoVencimento: loan.parcelas.find(p => !p.recebidoEm)?.vencimento ?? null, comprovanteEmAnalise: false,
    }))
    return { data: rows.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: rows.length, totalPages: Math.ceil(rows.length / pageSize) }
  }
  const id = Number(/^\/emprestimos\/(\d+)$/.exec(url)?.[1])
  const loan = summary.find(loan => loan.id === id)
  if (!loan) return null
  return { data: {
    ...loan, jurosBps: 1000, jurosMoraBps: 0, multaBps: 0, descontoFixoCentavos: 0,
    descontoJurosBps: 0, antecipacaoParcelaBps: 0, antecipacaoParcelaCentavos: 0,
    formaSaida: 'PIX', contaEntradaId: null, contaSaidaId: null, categoriaId: null,
    lancamentoAutomatico: false, lancamentoSaidaId: null, pagamentos: [], lembrete: null,
    linkPublico: `http://127.0.0.1:4196/#/emprestimos/publico/qa-${id}`, dataCotacao: hoje,
  } }
}
