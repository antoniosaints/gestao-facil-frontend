import { Chart as ChartJS } from 'chart.js'

// Padrão compartilhado por todos os gráficos, inclusive os que não definem escalas.
ChartJS.defaults.scale.grid.display = false

export { ChartJS }
