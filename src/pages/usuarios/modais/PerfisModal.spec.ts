import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import PerfisModal from './PerfisModal.vue'

const mocks=vi.hoisted(()=>({listar:vi.fn(),gerar:vi.fn(),salvar:vi.fn(),excluir:vi.fn(),success:vi.fn(),error:vi.fn(),confirm:vi.fn()}))
vi.mock('@/repositories/perfis-repository',()=>({PerfisRepository:{listar:mocks.listar,gerarComIa:mocks.gerar,salvar:mocks.salvar,excluir:mocks.excluir}}))
vi.mock('vue-toastification',()=>({useToast:()=>({success:mocks.success,error:mocks.error})}))
vi.mock('@/composables/useConfirm',()=>({useConfirm:()=>({confirm:mocks.confirm})}))
const slot={template:'<div><slot /></div>'}
const modalSlot={template:'<div><slot /><footer><slot name="footer" /></footer></div>'}
const input=defineComponent({props:['modelValue'],emits:['update:modelValue'],template:'<input :value="modelValue" @input="$emit(\'update:modelValue\',$event.target.value)" />'})
const checkbox=defineComponent({props:['modelValue','disabled'],emits:['update:modelValue'],template:'<input type="checkbox" :checked="modelValue" :disabled="disabled" @change="$emit(\'update:modelValue\',$event.target.checked)" />'})
const standard={id:1,nome:'Root',descricao:'Proprietário',codigoPadrao:'root',ativo:true,versao:1,permissoes:['vendas:visualizar','perfis:criar'],quantidadeUsuarios:1}
const custom={id:2,nome:'Consulta',codigoPadrao:null,ativo:true,versao:3,permissoes:['vendas:visualizar'],quantidadeUsuarios:0}
const data=(root=true,coreIa=false)=>({podeGerenciar:root,podeGerarComIa:coreIa,perfis:[standard,custom],modulos:[{codigo:'vendas',nome:'Vendas',appCodigo:null,permissoes:[{chave:'vendas:visualizar',nome:'Consultar vendas',somenteRoot:false},{chave:'vendas:criar',nome:'Criar vendas',somenteRoot:false}]},{codigo:'perfis',nome:'Perfis',appCodigo:null,permissoes:[{chave:'perfis:criar',nome:'Gerenciar perfis',somenteRoot:true}]}]})
async function render(root=true,coreIa=false){mocks.listar.mockResolvedValue(data(root,coreIa));const wrapper=mount(PerfisModal,{attachTo:document.body,props:{open:false},global:{stubs:{ModalView:modalSlot,Button:{template:'<button><slot /></button>'},Input:input,Textarea:input,Checkbox:checkbox,Switch:checkbox,Label:{template:'<label><slot /></label>'},Badge:slot}}});await wrapper.setProps({open:true});await flushPromises();return wrapper}
async function click(wrapper:any,text:string){const button=wrapper.findAll('button').find((button:any)=>button.text()===text);expect(button).toBeDefined();await button.trigger('click');await flushPromises()}
enableAutoUnmount(afterEach)
beforeEach(()=>{vi.clearAllMocks();mocks.salvar.mockResolvedValue({id:9});mocks.confirm.mockResolvedValue(true);mocks.gerar.mockResolvedValue({nome:'Vendedor de balcão',descricao:'Cadastro e vendas.',permissoes:['vendas:visualizar','vendas:criar'],observacoes:['Sem exclusão ou estorno de vendas.'],modulos:data().modulos})})
it('mostra padrões protegidos e apenas o catálogo dos módulos devolvidos pela conta',async()=>{
 const w=await render();expect(w.text()).toContain('Root');expect(w.text()).not.toContain('Restaurante');await click(w,'Ver permissões');expect(w.get('#access-profile-name').attributes('disabled')).toBeDefined();expect(w.findAll('button').some(b=>b.text()==='Salvar perfil')).toBe(false)
})
it('usuários sem root consultam e não criam perfis',async()=>{const w=await render(false);expect(w.text()).toContain('Somente o usuário root');expect(w.findAll('button').some(b=>b.text()==='Novo perfil')).toBe(false);expect(w.findAll('button').some(b=>b.text()==='Usar como base')).toBe(false)})
it('copia um padrão sem copiar permissões exclusivas do root',async()=>{
 const w=await render();await click(w,'Usar como base');await w.get('#access-profile-name').setValue('Vendas limitado');await w.get('form').trigger('submit');await flushPromises();expect(mocks.salvar).toHaveBeenCalledWith(expect.objectContaining({nome:'Vendas limitado',permissoes:['vendas:visualizar']}),undefined)
})
it('edita customizados com controle de versão e envia somente os campos do perfil',async()=>{
 const w=await render();await click(w,'Editar');await w.get('#access-profile-name').setValue('Consulta equipe');await w.get('form').trigger('submit');await flushPromises();expect(mocks.salvar).toHaveBeenCalledWith({nome:'Consulta equipe',descricao:'',ativo:true,permissoes:['vendas:visualizar'],versao:3},2);expect(w.emitted('changed')).toHaveLength(1)
})
it('oferece nova tentativa ao falhar a consulta',async()=>{mocks.listar.mockRejectedValueOnce({response:{data:{message:'Consulta indisponível'}}});const w=await render();expect(w.get('[role="alert"]').text()).toContain('Consulta indisponível');await click(w,'Tentar novamente');expect(w.text()).toContain('Root')})

it('oferece geração com IA apenas ao root com CORE IA ativo',async()=>{
 for(const [root,core] of [[true,false],[false,true],[true,true]]){
  const w=await render(root,core)
  expect(w.findAll('button').some(button=>button.text()==='Gerar perfil com IA')).toBe(root&&core)
  w.unmount()
 }
})
it('IA preenche nome, descrição e permissões, aguardando salvar o perfil',async()=>{
 const w=await render(true,true)
 await click(w,'Gerar perfil com IA')
 expect(w.findAll('button').find(button=>button.text()==='Gerar sugestão')?.attributes('disabled')).toBeDefined()
 await w.get('#profile-ai-request').setValue('Vendedor que cadastra clientes e cria vendas, sem excluir ou estornar.')
 await click(w,'Gerar sugestão')
 expect(mocks.gerar).toHaveBeenCalledOnce()
 expect(mocks.gerar.mock.calls[0]?.[0]).toContain('Vendedor que cadastra')
 expect(w.get('#access-profile-name').element).toHaveProperty('value','Vendedor de balcão')
 expect(w.text()).toContain('Perfil sugerido pela IA')
 expect(w.text()).toContain('Sem exclusão ou estorno')
 expect(w.findAll('input[type="checkbox"]:checked').length).toBeGreaterThanOrEqual(2)
 expect(mocks.salvar).not.toHaveBeenCalled()
 await w.get('form').trigger('submit');await flushPromises()
 expect(mocks.salvar).toHaveBeenCalledWith({nome:'Vendedor de balcão',descricao:'Cadastro e vendas.',ativo:true,permissoes:['vendas:visualizar','vendas:criar']},undefined)
})
it('mantém a descrição digitada para tentar novamente quando a franquia é excedida',async()=>{
 mocks.gerar.mockRejectedValueOnce({response:{status:429,data:{message:'Limite mensal de IA atingido.'}}})
 const w=await render(true,true);await click(w,'Gerar perfil com IA')
 await w.get('#profile-ai-request').setValue('Operador financeiro somente para consulta de lançamentos.')
 await click(w,'Gerar sugestão')
 expect(w.get('[role="alert"]').text()).toContain('Limite mensal de IA atingido.')
 expect(w.get('#profile-ai-request').element).toHaveProperty('value','Operador financeiro somente para consulta de lançamentos.')
 expect(mocks.salvar).not.toHaveBeenCalled()
 await click(w,'Gerar sugestão');expect(w.text()).toContain('Perfil sugerido pela IA')
})
it('bloqueia geração duplicada e ignora a resposta de uma janela já fechada',async()=>{
 let resolve!:(value:any)=>void
 mocks.gerar.mockImplementationOnce(()=>new Promise(value=>{resolve=value}))
 const w=await render(true,true);await click(w,'Gerar perfil com IA')
 await w.get('#profile-ai-request').setValue('Operador de vendas sem acesso ao financeiro.')
 await click(w,'Gerar sugestão')
 await (w.vm as any).generateWithAi()
 expect(mocks.gerar).toHaveBeenCalledOnce()
 expect(w.get('[role="status"]').text()).toContain('selecionando as permissões')
 const signal=mocks.gerar.mock.calls[0]?.[1] as AbortSignal
 await w.setProps({open:false});expect(signal.aborted).toBe(true)
 await w.setProps({open:true});await flushPromises()
 resolve({nome:'Não aplicar',descricao:'',permissoes:[],observacoes:[],modulos:data().modulos})
 await flushPromises()
 expect(w.find('form').exists()).toBe(false)
 expect(w.text()).not.toContain('Não aplicar')
 expect(mocks.salvar).not.toHaveBeenCalled()
})

it('mostra o ícone de informação somente quando há descrição, com tooltip acessível', async () => {
 const w = await render()
 const trigger = w.get('[aria-label="Descrição do perfil Root"]')
 expect(trigger.find('svg').exists()).toBe(true)
 expect(w.find('[aria-label="Descrição do perfil Consulta"]').exists()).toBe(false)
 expect(w.get('article').text()).not.toContain('Proprietário')
 ;(trigger.element as HTMLElement).focus()
 await flushPromises()
 expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Proprietário')
})
it('mantém o botão de salvar no rodapé associado ao formulário e permite copiar o padrão na consulta', async () => {
 const w = await render()
 await click(w, 'Ver permissões')
 await click(w, 'Usar como base')
 expect(w.get('#access-profile-name').attributes('disabled')).toBeUndefined()
 const save = w.get('footer button[type="submit"]')
 expect(save.attributes('form')).toBe(w.get('form').attributes('id'))
 expect(save.text()).toContain('Salvar perfil')
})
