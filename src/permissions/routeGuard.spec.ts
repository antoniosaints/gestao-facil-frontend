import { beforeEach, expect, it, vi } from 'vitest'
import { handleRouteGuard } from '@/composables/useRouterControl'
const mocks=vi.hoisted(()=>({ui:{usuarioLogged:{id:1,permissao:'admin',perfilPersonalizado:true,permissoesEfetivas:[] as string[],superAdmin:false},contaInfo:{vencimento:'2099-01-01'},restaurantAccess:{papeis:[]},loading:false,openSidebar:true,getDataUsuario:vi.fn()},info:vi.fn()}))
vi.mock('@/stores/ui/uiStore',()=>({useUiStore:()=>mocks.ui}))
vi.mock('vue-toastification',()=>({useToast:()=>({info:mocks.info,error:vi.fn()})}))
vi.mock('@/repositories/conta-repository',()=>({ContaRepository:{}}))
const route=(path:string,name='route',meta={})=>({path,fullPath:path,name,meta,query:{}}) as any
beforeEach(()=>{localStorage.clear();localStorage.setItem('gestao_facil:token','test');mocks.ui.usuarioLogged.permissoesEfetivas=[];mocks.ui.getDataUsuario.mockResolvedValue(undefined)})
it('permite o perfil próprio sem privilégios de módulos e sem cair em loop na home',async()=>{
 expect(await handleRouteGuard(route('/usuario/perfil','perfil-usuario',{permissao:1}),route('/'))).toBe(true)
 expect(await handleRouteGuard(route('/','home'),route('/','home'))).toEqual({name:'perfil-usuario'})
})
it('exige a permissão de visualizar e não confia no enum legado admin',async()=>{
 expect(await handleRouteGuard(route('/usuarios','usuarios',{permissao:4}),route('/'))).toEqual({name:'perfil-usuario'})
 mocks.ui.usuarioLogged.permissoesEfetivas=['usuarios:visualizar']
 expect(await handleRouteGuard(route('/usuarios','usuarios',{permissao:4}),route('/'))).toBe(true)
 expect(await handleRouteGuard(route('/financeiro/lancamentos','financeiro'),route('/usuarios'))).toEqual({name:'perfil-usuario'})
})
it('valida a dashboard explícita e o modo fácil pela mesma permissão',async()=>{
 expect(await handleRouteGuard(route('/dashboard'),route('/'))).toEqual({name:'perfil-usuario'})
 expect(await handleRouteGuard(route('/modofacil'),route('/'))).toEqual({name:'perfil-usuario'})
 mocks.ui.usuarioLogged.permissoesEfetivas=['dashboard:visualizar']
 expect(await handleRouteGuard(route('/dashboard'),route('/'))).toBe(true)
})
