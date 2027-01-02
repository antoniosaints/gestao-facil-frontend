<script setup lang="ts">
import { useUiStore } from '@/stores/ui/uiStore'
import { canPerform } from '@/hooks/authorize'
import { Menu } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { Usuarios } from '@/types/schemas';
import { useToast } from 'vue-toastification';
import { ref } from 'vue';
import { useConfirm } from '@/composables/useConfirm';
import { useUsuarioStore } from '@/stores/usuarios/useUsuarios';
import { UsuarioRepository } from '@/repositories/usuario-repository';

const store = useUsuarioStore()
const ui = useUiStore()
const openDelete = ref(false)

const { data } = defineProps<{
    data: Usuarios,
}>()

const toast = useToast()

async function deletar(id: number) {
    if (!id) return toast.error('ID não informado!')
    const confirm = await useConfirm().confirm({
        variant: 'alert-dialog',
        title: 'Excluir usuário',
        message: 'Tem certeza que deseja excluir este usuário?',
        confirmText: 'Sim, excluir!',
    })
    if (!confirm) return
    try {
        await UsuarioRepository.delete(id)
        store.updateTable()
        toast.success('Usuário deletado com sucesso')
        openDelete.value = false
    } catch (error) {
        console.log(error)
        toast.error('Erro ao deletar o usuário')
        openDelete.value = false
    }
}
</script>

<template>
    <DropdownMenu>
        <DropdownMenuTrigger as-child>
            <Button variant="default" class="w-8 h-8 p-0 text-white">
                <span class="sr-only">Abrir opções</span>
                <Menu class="w-4 h-4" />
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
            <DropdownMenuItem v-if="canPerform(ui.usuarioLogged, 'usuarios:editar') && (data.permissao !== 'root' || ui.usuarioLogged.permissao === 'root')" @click="store.openUpdate(data.id!)">
                <i class="fa-regular fa-pen-to-square mr-1"></i>
                Editar
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem v-if="data.permissao !== 'root' && canPerform(ui.usuarioLogged, 'usuarios:excluir')" class="text-danger" @click="deletar(data.id!)">
                <i class="fa-regular fa-trash-can mr-1"></i>
                Excluir
            </DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>
</template>