import { formatPrivateCurrency as formatCurrencyBR } from '@/utils/monetaryVisibility'
import type { ComposicaoSaldoAtual } from '@/types/dashboardFinanceiro'
import type { Plugin } from 'chart.js'


/** Os resultados continuam visíveis sem abrir o tooltip, em uma área só de gráfico. */
export function monthlyResultLabels(color: () => string, background: () => string = () => '#ffffff', negative: () => string = () => '#e11d48'): Plugin<'bar'> {
  return { id: 'monthly-result-values', afterDatasetsDraw(chart) {
    const dataset = chart.data.datasets[2]
    if (!dataset || !chart.isDatasetVisible(2)) return
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.font = `600 12px ${chart.options.font?.family || 'system-ui'}`
    ctx.textAlign = 'center'
    chart.getDatasetMeta(2).data.forEach((bar, index) => {
      const value = Number(dataset.data[index])
      if (!Number.isFinite(value)) return
      const { x, y } = bar.getProps(['x', 'y'], true)
      ctx.textBaseline = 'bottom'
      const label = formatCurrencyBR(value)
      const half = ctx.measureText(label).width / 2
      const labelX = Math.min(chartArea.right - half, Math.max(chartArea.left + half, x))
      const labelY = Math.max(chartArea.top + 14, Math.min(chartArea.bottom - 6, y - 12))
      ctx.lineWidth = 5
      ctx.lineJoin = 'round'
      ctx.strokeStyle = background()
      ctx.strokeText(label, labelX, labelY)
      ctx.fillStyle = value < 0 ? negative() : color()
      ctx.fillText(label, labelX, labelY)
    })
    ctx.restore()
  } }
}

export function participacaoContas(data: ComposicaoSaldoAtual) {
  const soma = data.contas.reduce((total, conta) => total + conta.saldoAtualCentavos, 0)
  const absoluto = data.contas.reduce((total, conta) => total + Math.abs(conta.saldoAtualCentavos), 0)
  const positivos = data.contas.reduce((total, conta) => total + Math.max(0, conta.saldoAtualCentavos), 0)
  const negativos = data.contas.reduce((total, conta) => total + Math.min(0, conta.saldoAtualCentavos), 0)
  const maximo = Math.max(1, ...data.contas.map(conta => Math.abs(conta.saldoAtualCentavos)))
  const reconciliado = soma === data.saldoAtualCentavos
  return { soma, absoluto, positivos, negativos, reconciliado,
    contas: data.contas.map(conta => ({ ...conta,
      percentual: absoluto && reconciliado ? Math.abs(conta.saldoAtualCentavos) / absoluto * 100 : null,
      largura: reconciliado ? Math.abs(conta.saldoAtualCentavos) / maximo * 50 : 0,
    })).sort((a, b) => Math.abs(b.saldoAtualCentavos) - Math.abs(a.saldoAtualCentavos) || a.nome.localeCompare(b.nome)),
  }
}
