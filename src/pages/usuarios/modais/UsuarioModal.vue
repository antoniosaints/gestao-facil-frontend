<script setup lang="ts">
import { phoneMaskOptions } from '@/lib/imaska'
import { vMaska } from '@/lib/maska'
import ModalView from '@/components/formulario/ModalView.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { UsuarioRepository } from '@/repositories/usuario-repository';
import { useUiStore } from '@/stores/ui/uiStore';
import { useUsuarioStore } from '@/stores/usuarios/useUsuarios';
import { useToast } from 'vue-toastification';
import { ref, computed, watch } from 'vue'
import { PerfisRepository, type PerfilAcesso } from '@/repositories/perfis-repository'
import { canPerform } from '@/hooks/authorize'

const toast = useToast()
const store = useUsuarioStore()
const uiStore = useUiStore()
const profiles = ref<PerfilAcesso[]>([])
const profilesLoading = ref(false)
const profilesError = ref('')
const isOwner = computed(() => store.form.permissao === 'root')
const profileSelection = computed({ get: () => store.form.perfilAcessoId ? String(store.form.perfilAcessoId) : '', set: value => {
    store.form.perfilAcessoId = value ? Number(value) : null
    const profile = profiles.value.find(profile => profile.id === store.form.perfilAcessoId)
    if (profile) store.form.permissao = profile.codigoPadrao || 'admin'
} })
const availableProfiles = computed(() => profiles.value.filter(profile => profile.podeAtribuir || profile.id === store.form.perfilAcessoId))
async function loadProfiles() {
    profilesLoading.value = true; profilesError.value = ''
    try {
        profiles.value = (await PerfisRepository.listar()).perfis
        if (!store.form.perfilAcessoId) store.form.perfilAcessoId = profiles.value.find(profile => profile.codigoPadrao === store.form.permissao)?.id || null
    } catch (error: any) { profilesError.value = error.response?.data?.message || 'Não foi possível carregar os perfis.' }
    finally { profilesLoading.value = false }
}
watch(() => store.openModal, value => { if (value) void loadProfiles() })


async function submit() {
    try {
        if (profilesLoading.value || profilesError.value || !store.form.perfilAcessoId) return
        const form = store.form
        await UsuarioRepository.save({
            id: form.id, nome: form.nome, email: form.email, senha: form.senha,
            perfilAcessoId: form.perfilAcessoId, permissao: form.permissao, status: form.status,
            telefone: form.telefone, biografia: form.biografia, endereco: form.endereco,
            emailReceiver: form.emailReceiver, pushReceiver: form.pushReceiver,
        })
        if (uiStore.usuarioLogged.id === store.form.id) {
            await uiStore.getDataUsuario()
        }
        toast.success("Registro salvo com sucesso!")
        store.updateTable()
        store.reset()
        store.openModal = false
    } catch (e: any) {
        console.log(e)
        toast.error(e.response?.data?.message || 'Não foi possível salvar o usuário.')
    }
}
</script>

<template>
    <ModalView v-model:open="store.openModal" description="Preencha dos dados do usuário" title="Formulário de usuários"
        size="2xl">
        <form @submit.prevent="submit" class="flex flex-col px-4">
            <div class="bg-background dark:bg-background-dark rounded-md w-full h-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="w-full gap-2 flex flex-col sm:col-span-2">
                    <Label for="nome">Nome</Label>
                    <Input id="nome" required v-model="store.form.nome" placeholder="Nome" />
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="email">E-mail</Label>
                    <Input id="email" required type="email" v-model="store.form.email" placeholder="E-mail" />
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="senha">Senha</Label>
                    <Input id="senha" :required="!store.form.id" minlength="8" type="password" v-model="store.form.senha"
                        placeholder="Senha de acesso" /><p v-if="store.form.id" class="text-xs text-muted-foreground">Deixe em branco para manter a senha atual.</p>
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="telefone">Telefone</Label>
                    <Input type="tel" inputmode="tel" v-maska="phoneMaskOptions" id="telefone" v-model="store.form.telefone" placeholder="(00) 00000-0000" />
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="endereco">Endereço</Label>
                    <Input id="endereco" v-model="store.form.endereco" placeholder="Endereço" />
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="access-profile">Perfil de acesso</Label>
                    <Select id="access-profile" v-model="profileSelection" :disabled="isOwner || profilesLoading || !canPerform(uiStore.usuarioLogged, 'usuarios:atribuir_perfil')">
                        <SelectTrigger class="w-full bg-card"><SelectValue :placeholder="profilesLoading ? 'Carregando perfis…' : 'Selecione um perfil'" /></SelectTrigger>
                        <SelectContent><SelectItem v-for="profile in availableProfiles" :key="profile.id" :value="String(profile.id)">{{ profile.nome }}</SelectItem></SelectContent>
                    </Select>
                    <p v-if="profilesError" role="alert" class="text-xs text-destructive">{{ profilesError }} <button type="button" class="underline" @click="loadProfiles">Tentar novamente</button></p>
                </div>
                <div class="w-full gap-2 flex flex-col">
                    <Label for="status">Status</Label>
                    <Select id="status" v-model="store.form.status" :disabled="isOwner">
                        <SelectTrigger class="w-full bg-card">
                            <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ATIVO">Ativo</SelectItem>
                            <SelectItem value="INATIVO">Inativo</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div class="w-full gap-2 flex flex-col sm:col-span-2">
                    <label for="entrada" class="block text-sm font-medium mb-0 md:col-span-12">
                        Notificações
                    </label>
                    <div class="grid grid-cols-12 md:space-x-2 gap-2 items-center md:col-span-12">
                        <div class="col-span-12 md:col-span-6">
                            <label for="emailreceiver"
                                class="border bg-card border-border px-3 py-[8px] rounded-lg flex items-center cursor-pointer">
                                <div class="flex items-center">
                                    <label class="relative inline-flex items-center cursor-pointer">
                                        <Switch id="emailreceiver" v-model:model-value="store.form.emailReceiver" />
                                        <span class="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300">E-mails
                                            de aviso</span>
                                    </label>
                                </div>
                            </label>
                        </div>
                        <div class="col-span-12 md:col-span-6">
                            <label for="pushreceiver"
                                class="border bg-card border-border px-3 py-[8px] rounded-lg flex items-center cursor-pointer">
                                <div class="flex items-center">
                                    <label class="relative inline-flex items-center cursor-pointer">
                                        <Switch id="pushreceiver" v-model:model-value="store.form.pushReceiver" />
                                        <span
                                            class="ml-2 text-sm font-medium text-gray-900 dark:text-gray-300">Notificações
                                            Push</span>
                                    </label>
                                </div>
                            </label>
                        </div>
                    </div>
                </div>
                <div class="w-full gap-2 flex flex-col sm:col-span-2">
                    <Label for="biografia">Biografia</Label>
                    <Textarea id="biografia" rows="4" v-model="store.form.biografia" placeholder="Biografia"></Textarea>
                </div>
            </div>
            <div class="flex flex-wrap justify-end gap-2 mt-4">
                <Button type="button" variant="secondary" @click="store.openModal = false">
                    Fechar
                </Button>
                <Button v-if="canPerform(uiStore.usuarioLogged, store.form.id ? 'usuarios:editar' : 'usuarios:criar')" class="text-white" type="submit" :disabled="profilesLoading || Boolean(profilesError) || !store.form.perfilAcessoId">
                    Registrar
                </Button>
            </div>
        </form>
    </ModalView>
</template>