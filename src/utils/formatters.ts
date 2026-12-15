import { differenceInYears, format, getMonth, isValid, parse, parseISO } from 'date-fns'
import Decimal from 'decimal.js'
import { ptBR } from 'date-fns/locale'

export const formatToMoneyValue = (value: any) => {
  const roundedValue = parseFloat(value.toFixed(2))
  return roundedValue.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

export const formatToNumberValue = (value: string | number): number => {
  if (typeof value !== 'string') return Number(value)

  // Se for uma string vazia, retorne 0
  if (typeof value === 'string' && value.trim() === '') return 0

  // Remove espaços e símbolos de moeda
  value = value.trim().replace(/[^\d.,-]/g, '')

  // Se tiver vírgula e ponto, assume que vírgula é decimal (ex: 1.234,56)
  if (value.includes(',') && value.includes('.')) {
    value = value.replace(/\./g, '').replace(',', '.')
  }
  // Se tiver só vírgula, substitui por ponto
  else if (value.includes(',')) {
    value = value.replace(',', '.')
  }

  const number = parseFloat(value)
  return isNaN(number) ? 0 : number
}
export const formatToMoneyDecimalValue = (valor: Decimal | number): string => {
  return `R$ ${new Decimal(valor).toFixed(2)}`
}
export function formatCurrencyBR(value: number | string): string {
  const valueFormated = typeof value === 'string' ? formatToNumberValue(value) : value
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valueFormated)
}

const paymentMethodLabels: Record<string, string> = {
  DINHEIRO: 'Dinheiro',
  CARTAO: 'Cartão',
  CREDITO: 'Crédito',
  DEBITO: 'Débito',
  CREDIARIO: 'Crediário',
  PIX: 'PIX',
  BOLETO: 'Boleto',
  TRANSFERENCIA: 'Transferência',
  CHEQUE: 'Cheque',
  GATEWAY: 'Gateway',
  OUTRO: 'Outro',
  DEPOSITO: 'Depósito',
  NA_ENTREGA: 'Pagamento na entrega',
  CHECKOUT_PRO: 'Pagamento online',
  MESA: 'Pagamento na mesa',
  NAO_INFORMADO: 'Não informado',
  'NÃO INFORMADO': 'Não informado',
}

/** Rótulo legível para formas do financeiro, PDV e restaurante. */
export function formatPaymentMethodLabel(method?: string | null): string {
  const normalized = method?.trim().toUpperCase()
  if (!normalized) return 'Não informado'
  return paymentMethodLabels[normalized]
    || normalized.toLocaleLowerCase('pt-BR').replace(/_/g, ' ').replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase('pt-BR'))
}

/** Use o total do lançamento, nunca a quantidade de parcelas filtradas/pendentes. */
export function formatParcelaLabel(
  numero: number,
  total?: number | null,
  formato: 'completo' | 'curto' | 'numero' = 'completo',
): string {
  if (numero === 0) return 'Entrada'
  if (numero === 1 && total === 1) return 'À vista'
  const temTotal = total != null && total > 0
  if (formato === 'curto') return temTotal ? `${numero}/${total}` : String(numero)
  return temTotal && formato === 'completo' ? `Parcela ${numero} de ${total}` : `Parcela ${numero}`
}

export const formatLabel = (
  label: string,
  color: string,
  icon: string,
  capitalize: boolean = true,
) => {
  const baseClasses = `inline-flex items-center gap-1 px-2 py-0.5 border-2 rounded-xl w-max`
  return `<span class="${baseClasses} text-${color}-800 border-${color}-400 dark:border-${color}-700 dark:text-${color}-300">
    <i class="${icon}"></i>
    <span>${capitalize ? formatToCapitalize(label) : label}</span>
  </span>`
}

export function getLettersName(name: string | null | undefined, letters: number = 2): string {
  const split = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!split.length) return '--'
  let sigla = ''
  if (split.length > 1) {
    sigla = split[0][0] + split[1][0]
  } else {
    sigla = split[0].slice(0, letters)
  }

  return sigla.toUpperCase()
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length === 11) {
    return cleaned.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3')
  }
  if (cleaned.length === 10) {
    return cleaned.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3')
  }
  return phone
}
export function formatToCapitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
}
export function formatToLowerCase(text: string): string {
  return text.toLowerCase()
}
export function formatToUpperCase(text: string): string {
  return text.toUpperCase()
}
export function formatGetWeekdayName(date: string | Date): string {
  const parsed = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsed)) return ''
  return format(parsed, 'EEEE', { locale: ptBR })
}
export function formatGetDateDetails(date: string | Date): {
  mesNumero: number
  mesNome: string
  diaSemana: string
} {
  const parsed = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(parsed)) return { mesNumero: 0, mesNome: '', diaSemana: '' }

  return {
    mesNumero: getMonth(parsed) + 1, // getMonth retorna de 0 a 11
    mesNome: format(parsed, 'MMMM', { locale: ptBR }),
    diaSemana: format(parsed, 'EEEE', { locale: ptBR }),
  }
}
export function formatGetYearsOld(dataNascimento: string | Date): number {
  const parsed = typeof dataNascimento === 'string' ? parseISO(dataNascimento) : dataNascimento
  if (!isValid(parsed)) return 0
  return differenceInYears(new Date(), parsed)
}
export function formatCPF(cpf: string): string {
  return cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
}
export function formatCNPJ(cnpj: string): string {
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')
}

export function formatGerarSlug(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .join('-')
}

export function formatGerarIdUnicoSimples(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 8)
  return `${timestamp}-${random}`
}

export function formatDateToPtBR(input: string | Date, showTime?: boolean): string {
  try {
    const date: Date = typeof input === 'string' ? parseISO(input) : input

    if (!isValid(date)) return 'Data inválida'

    const hasTime = typeof input === 'string' && /T\d{2}:\d{2}/.test(input)

    const pattern = hasTime && showTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy'

    return format(date, pattern, { locale: ptBR })
  } catch {
    return 'Data inválida'
  }
}
export function formatParsePtBRToDate(datePtBR: string): Date | null {
  const hasTime = /\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}/.test(datePtBR)
  const pattern = hasTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy'

  const parsedDate = parse(datePtBR, pattern, new Date())

  return isValid(parsedDate) ? parsedDate : null
}

/**
 * Duração legível a partir de milissegundos ("45s", "12min", "2h 05min", "3d 4h").
 * Usada nos indicadores de atendimento, que são lidos de relance: a ordem de grandeza
 * comunica mais que a precisão.
 *
 * `null` significa "não medido" e vira "—" — diferente de zero, que é uma duração real.
 */
export function formatDuracaoMs(ms: number | null | undefined): string {
  if (ms == null) return '—'
  if (ms < 1000) return '0s'
  const segundos = Math.floor(ms / 1000)
  if (segundos < 60) return `${segundos}s`
  const minutos = Math.floor(segundos / 60)
  if (minutos < 60) return `${minutos}min`
  const horas = Math.floor(minutos / 60)
  const restoMin = minutos % 60
  if (horas < 24) return restoMin ? `${horas}h ${String(restoMin).padStart(2, '0')}min` : `${horas}h`
  const dias = Math.floor(horas / 24)
  const restoH = horas % 24
  return restoH ? `${dias}d ${restoH}h` : `${dias}d`
}
