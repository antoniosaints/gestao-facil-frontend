export function appConfigurationPermission(code: string): string {
  return ({
    api: 'integracoes:gerenciar_tokens', whatsapp: 'whatsapp:configurar', atendimento: 'whatsapp:configurar',
    'loja-virtual': 'loja_virtual:configurar', reservas: 'reservas:configurar', arena: 'arena:gerenciar_quadras',
    'notas-fiscais': 'notas_fiscais:configurar', ourives: 'ourive:configurar',
    'restaurante-delivery': 'restaurante:configuracoes_gerenciar',
  } as Record<string,string>)[code] ?? 'configuracoes:gerenciar_integracoes'
}
