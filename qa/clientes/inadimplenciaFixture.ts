import type { InadimplenciaItem } from '../../src/repositories/inadimplencia-repository'

const item: InadimplenciaItem = {
  id: 70,
  Uid: 'LAN_DEMO70',
  descricao: 'Contrato de manutenção',
  status: 'ATRASADO',
  cliente: { id: 28, nome: 'Mariana Costa' },
  valorPendente: 1850,
  valorAtrasado: 350,
  parcelasPendentes: 3,
  parcelasAtrasadas: 1,
  diasAtraso: 11,
  proximoVencimento: '2026-12-28T12:00:00Z',
  proximoLembrete: null,
  lembrete: {
    ativo: true, origem: 'CONFIG_CLIENTE', dias: [-1, 0, 1],
    canais: { whatsapp: true, email: false, sms: false },
    mensagemCustom: null, temOverride: false, overrideAtivo: null, temConfigCliente: true,
  },
}

export function inadimplenciaFixture(url: string, params: Record<string, any> = {}) {
  const empty = new URLSearchParams(window.location.search).get('inadimplenciaVazia') === '1'
  if (url === '/lancamentos/inadimplencia/resumo')
    return { data: {
      totalAReceber: empty ? 0 : 1850, totalAtrasado: empty ? 0 : 350,
      clientesInadimplentes: empty ? 0 : 1, lancamentosComLembrete: empty ? 0 : 1,
    } }
  if (url === '/lancamentos/inadimplencia/config')
    return { data: { horaEnvio: 9, dias: [-1, 0, 1], mensagem: null, mensagemModelo: 'Olá {cliente}, valor em aberto: {valor}.' } }
  if (url === '/lancamentos/inadimplencia') {
    const rows = empty || params.status === 'A_VENCER' ||
      (params.search && !`${item.cliente!.nome} ${item.descricao} ${item.Uid}`.toLowerCase().includes(String(params.search).toLowerCase()))
      ? [] : [item]
    return { data: rows, page: 1, pageSize: 10, total: rows.length, totalPages: 1 }
  }
}
