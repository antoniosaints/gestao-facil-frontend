import { describe, expect, it } from 'vitest'
import { canPerform, hasPermission } from '@/hooks/authorize'
import { pagePermission } from './pagePolicy'
import { filterMenuPermissions } from './menuPolicy'
import { formPermission } from '@/modofacil/application/formPermissions'
import type { Usuarios } from '@/types/schemas'
const actor = (grants: string[], changes = {}) => ({ permissao: 'admin', perfilPersonalizado: true, superAdmin: false, permissoesEfetivas: grants, ...changes }) as Usuarios

describe('perfis por ação', () => {
  it('o enum admin de compatibilidade não concede ações ausentes do perfil', () => {
    const user=actor(['financeiro:visualizar'])
    expect(canPerform(user,'financeiro:visualizar')).toBe(true)
    expect(canPerform(user,'financeiro:estornar_financeiro')).toBe(false)
    expect(hasPermission(user,4)).toBe(false)
    expect(hasPermission(user,3,'financeiro:lancar_financeiro')).toBe(false)
    expect(canPerform(actor([],{permissoesEfetivas:undefined}),'usuarios:excluir')).toBe(false)
  })
  it('preserva os papéis padrão e exige superAdmin real para a plataforma', () => {
    expect(canPerform({permissao:'gerente'} as Usuarios,'financeiro:lancar_financeiro')).toBe(true)
    expect(canPerform({permissao:'vendedor'} as Usuarios,'financeiro:lancar_financeiro')).toBe(false)
    expect(canPerform({permissao:'root'} as Usuarios,'perfis:criar')).toBe(true)
    expect(canPerform({permissao:'admin'} as Usuarios,'perfis:criar')).toBe(false)
    expect(canPerform(actor(['plataforma:administrar']),'plataforma:administrar')).toBe(false)
  })
  it('rotas e modais exigem suas ações, incluindo modo fácil e capacidades nativas', () => {
    expect(pagePermission('/usuarios')).toBe('usuarios:visualizar')
    expect(pagePermission('/financeiro/lancamentos')).toBe('financeiro:visualizar')
    expect(pagePermission('/modofacil/financeiro/novo')).toBe('financeiro:lancar_financeiro')
    expect(pagePermission('/comandas')).toBe('restaurante:comandas_operar')
    expect(pagePermission('/restaurante/kds')).toBe('restaurante:kds_visualizar')
    expect(pagePermission('/ourive/ordens',{ouriveCapability:'PRODUCAO'})).toBe('ourive:producao')
    expect(formPermission({form:'venda-editar'})).toBe('vendas:editar')
    expect(formPermission({form:'financeiro-cobranca-nova'})).toBe('financeiro:gerenciar_cobrancas')
    expect(formPermission({form:'estoque',params:{operacao:'descarte'}})).toBe('produtos:descartar_estoque')
  })
  it('filtra menu por perfil e por módulo instalado', () => {
    const items:any=[{nome:'Usuários',link:'/usuarios',show:true},{nome:'Financeiro',link:'/financeiro/lancamentos',show:true},{nome:'Reservas',link:'/reservas',show:true}]
    const menu=filterMenuPermissions(items,actor(['usuarios:visualizar','reservas:visualizar']),{})
    expect(menu.map(item=>item.show)).toEqual([true,false,false])
    expect(filterMenuPermissions([{nome:'Usuários',link:'/usuarios',show:false}] as any,actor(['usuarios:visualizar']))[0]?.show).toBe(true)
  })
})
