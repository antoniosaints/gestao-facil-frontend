import { mount } from '@vue/test-utils'
import { describe, it, expect, vi } from 'vitest'
import CoreIaReportFile from './CoreIaReportFile.vue'
const file = {
  id: 'report',
  title: 'Relatório financeiro',
  name: 'financeiro.pdf',
  mimeType: 'application/pdf' as const,
  size: 12,
}
describe('Anexo PDF do Core IA', () => {
  it('permite pedir novamente um arquivo removido da memória e não tenta baixar', () => {
    const wrapper = mount(CoreIaReportFile, { props: { file } })
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('gerar o relatório novamente')
    wrapper.unmount()
  })
  it('recusa conteúdo inválido sem criar URL ou iniciar download', async () => {
    URL.createObjectURL = vi.fn()
    const wrapper = mount(CoreIaReportFile, {
      props: { file: { ...file, data: btoa('not a pdf') } },
    })
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível baixar')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
