<script setup lang="ts">
import { formatPrivateCurrency as privateCurrency } from '@/utils/monetaryVisibility'

import ModalView from "@/components/formulario/ModalView.vue";
import Select2Ajax from "@/components/formulario/Select2Ajax.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumberField, NumberFieldContent, NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput } from "@/components/ui/number-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProdutoVarianteRepository } from "@/repositories/produto-repository";
import { useVendasStore } from "@/stores/vendas/useVenda";
import type { ClientesFornecedores, FormularioVenda } from "@/types/schemas";
import http from "@/utils/axios";
import { computed, onMounted, ref, watch } from "vue";
import { POSITION, useToast } from "vue-toastification";
import { vMaska } from "@/lib/maska"
import { moneyMaskOptions } from "@/lib/imaska";
import { HandCoins, Trash } from "lucide-vue-next";
import Calendarpicker from "@/components/formulario/calendarpicker.vue";
import IaTextAssistant from "@/components/ia/IaTextAssistant.vue";
import { useClientesStore } from "@/stores/clientes/useClientes";
import { useUiStore } from "@/stores/ui/uiStore";
import { hasPermission } from "@/hooks/authorize";

import { ComboRepository } from "@/repositories/combo-repository";
import { loadSaleFiscalConfig } from "../saleFiscalConfig";

const description = ref('Preencha os campos abaixo')
const toast = useToast()
const store = useVendasStore()
const storeUi = useUiStore()
const storeCliente = useClientesStore()

const labelProdutoInsert = ref<string>('')
const addItemForm = ref<{ id: number | null, preco: number | string | null, quantidade: number, tipo: 'PRODUTO' | 'COMBO' }>({
    id: null,
    preco: null,
    quantidade: 1,
    tipo: 'PRODUTO'
})

// Forma de pagamento da venda. No crediário, a venda gera o financeiro parcelado
// a receber (mesma lógica do PDV PRO).
function getDefaultCrediarioFirstDueDate() {
    const data = new Date()
    data.setMonth(data.getMonth() + 1)
    return data
}

function formatCrediarioDateForApi(value: Date | string | null) {
    if (!value) return null
    const parsed = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(parsed.getTime())) return null
    return parsed.toISOString()
}

const paymentMethod = ref<string>('DINHEIRO')
const tipoDocumentoFiscal = ref<'NENHUM' | 'NFE' | 'NFCE'>('NENHUM')
const fiscalTypes = ref({ nfe: false, nfce: false })
const crediarioParcelas = ref<number>(1)
const crediarioPrimeiroVencimento = ref<Date | string | null>(getDefaultCrediarioFirstDueDate())

const valorParcelaCrediario = computed(() => {
    const parcelas = Math.max(1, Number(crediarioParcelas.value) || 1)
    return resumoCarrinho.value.total / parcelas
})

function resetPagamentoVenda() {
    paymentMethod.value = 'DINHEIRO'
    crediarioParcelas.value = 1
    crediarioPrimeiroVencimento.value = getDefaultCrediarioFirstDueDate()
}

// Abre o cadastro de cliente e já seleciona o recém-criado no select da venda.
function abrirCadastroClienteVenda() {
    storeCliente.openSave((novo: ClientesFornecedores) => {
        if (novo?.id != null) store.form.clienteId = Number(novo.id)
    })
}

async function submitFormularioVenda() {
    if (store.carrinho.length === 0) {
        toast.error('Adicione pelo menos um item ao carrinho', { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
        return;
    }

    const hasId = store.form.id;

    if (resumoCarrinho.value.total <= 0) {
        toast.error('O valor total da venda deve ser maior que zero', { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
        return;
    }

    // Validações do crediário (apenas em nova venda), espelhando o PDV PRO.
    if (!hasId && paymentMethod.value === 'CREDIARIO') {
        if (!store.form.clienteId) {
            toast.error('Selecione um cliente para lançar o crediário da venda', { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
            return;
        }
        if (!Number.isInteger(Number(crediarioParcelas.value)) || Number(crediarioParcelas.value) < 1) {
            toast.error('Informe em quantas vezes será o crediário', { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
            return;
        }
        if (!formatCrediarioDateForApi(crediarioPrimeiroVencimento.value)) {
            toast.error('Informe uma data válida para a primeira parcela', { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
            return;
        }
    }

    try {
        const data: FormularioVenda & {
            itens: { id: number, nome: string, quantidade: number, tipo: 'SERVICO' | 'PRODUTO' | 'COMBO', preco: number }[]
            pagamento?: string
            crediarioParcelas?: number | null
            crediarioPrimeiroVencimento?: string | null
        } = {
            id: store.form.id,
            data: store.form.data!,
            desconto: store.form.desconto ? getValorDesconto.value : 0,
            status: store.form.status,
            clienteId: store.form.clienteId,
            vendedorId: store.form.vendedorId,
            garantia: store.form.garantia,
            observacoes: store.form.observacoes,
            pagamento: paymentMethod.value,
            tipoDocumentoFiscal: tipoDocumentoFiscal.value,
            crediarioParcelas: paymentMethod.value === 'CREDIARIO' ? Number(crediarioParcelas.value) : null,
            crediarioPrimeiroVencimento: paymentMethod.value === 'CREDIARIO'
                ? formatCrediarioDateForApi(crediarioPrimeiroVencimento.value)
                : null,
            itens: store.carrinho.map(item => ({
                id: item.id,
                nome: item.produto,
                quantidade: item.quantidade,
                tipo: item.tipo || 'PRODUTO',
                preco: item.preco
            }))
        };
        await http.post(`vendas/criar${hasId ? `?id=${hasId}` : ''}`, data);

        if (hasId) {
            toast.success('Venda atualizada com sucesso!');
        } else {
            toast.success('Venda criada com sucesso!');
        }

        resetPagamentoVenda();
        store.updateTable();
        store.openModal = false;
    } catch (error: any) {
        console.log(error);
        const msg = error?.response?.data?.message || 'Ocorreu um erro ao registrar a venda';
        toast.error(msg, { timeout: 3000, position: POSITION.BOTTOM_RIGHT });
    }
}

function clearCart() {
    store.carrinho = [];
    localStorage.setItem('gestao_facil:cartVendas', JSON.stringify(store.carrinho));
}

function clearFormularioAddItem() {
    addItemForm.value.id = null;
    addItemForm.value.preco = null;
    addItemForm.value.quantidade = 1;
}

function addToCartVendas() {
    if (!addItemForm.value.id || !addItemForm.value.quantidade || !addItemForm.value.preco) {
        return toast.error('Preencha todos os campos (Produto, Quantidade e Preço)');
    }

    // Verifica se o produto já foi adicionado
    const exists = store.carrinho.some(item => item.id === addItemForm.value.id && (item.tipo || 'PRODUTO') === addItemForm.value.tipo);
    if (exists) {
        return toast.error('Este produto já está na lista.');
    }

    const newItem = {
        id: addItemForm.value.id,
        produto: labelProdutoInsert.value,
        quantidade: addItemForm.value.quantidade,
        preco: parseFloat(String(addItemForm.value.preco).replace(',', '.')),
        subtotal: +(parseFloat(String(addItemForm.value.preco).replace(',', '.')) * addItemForm.value.quantidade),
        tipo: addItemForm.value.tipo
    };

    store.carrinho.push(newItem);
    localStorage.setItem('gestao_facil:cartVendas', JSON.stringify(store.carrinho));

    clearFormularioAddItem();
}


function removeFromCartVendas(produtoId: number, tipo?: 'PRODUTO' | 'SERVICO' | 'COMBO') {
    const novoCarrinho = store.carrinho.filter(item =>
        Number(item.id) !== Number(produtoId) || (item.tipo || 'PRODUTO') !== (tipo || 'PRODUTO')
    );

    store.carrinho = novoCarrinho;
    localStorage.setItem('gestao_facil:cartVendas', JSON.stringify(novoCarrinho));
}

function calculateTotalCartVendas() {
    const total = store.carrinho.reduce((sum, item) => {
        return sum + item.subtotal;
    }, 0);

    return total.toFixed(2);
}

function clearCartVendas() {
    localStorage.removeItem('gestao_facil:cartVendas');
    store.carrinho = [];
}

const getValorDesconto = computed(() => {
    if (store.carrinho.length === 0) return 0;

    const subtotalValue = store.carrinho.reduce((total, item) => {
        // substitui vírgula por ponto para parseFloat funcionar corretamente
        const preco = item.preco;
        return total + preco * item.quantidade;
    }, 0);

    const descontoRaw = parseFloat(String(store.form.desconto).replace(',', '.')) || 0;

    if (store.tipoDesconto === 'PORCENTAGEM') {
        return subtotalValue * (descontoRaw / 100);
    } else {
        return descontoRaw;
    }
});

const maxQuantidadeAdd = ref(999999999999999);
const ableAdd = ref(true);
async function getValorProduto(id: number) {
    try {
        ableAdd.value = true
        if (addItemForm.value.tipo === 'COMBO') {
            const combo = (await ComboRepository.options('VENDA')).find((item) => item.id === Number(id))
            if (!combo) throw new Error('Combo não encontrado')
            if (!combo.disponivel) {
                ableAdd.value = false
                addItemForm.value.id = null
                return toast.error(combo.motivoIndisponivel || 'Combo indisponível')
            }
            addItemForm.value.quantidade = 1
            maxQuantidadeAdd.value = combo.quantidadeDisponivel ?? 999999999
            addItemForm.value.preco = combo.preco
            return
        }
        const { data } = await ProdutoVarianteRepository.get(id);
        if (data.estoque <= 0) {
            addItemForm.value.preco = null;
            addItemForm.value.id = null;
            maxQuantidadeAdd.value = 1
            ableAdd.value = false
            return toast.error('Produto sem estoque disponível', {
                timeout: 3000,
                position: POSITION.BOTTOM_RIGHT
            });
        }

        if (data.estoque <= data.minimo) {
            toast.warning('Produto com estoque baixo, por favor, verificar o estoque antes de adicionar ao carrinho', { timeout: 3000 });
        }

        addItemForm.value.quantidade = 1
        maxQuantidadeAdd.value = data.estoque

        addItemForm.value.preco = data.preco;
    } catch (error) {
        addItemForm.value.preco = null;
        toast.warning('Erro ao buscar o produto, informe o preço manualmente', {
            timeout: 3000
        });
    }
}

watch(() => addItemForm.value.id, (id) => {
    if (id) {
        getValorProduto(id);
    } else {
        addItemForm.value.preco = null
    }
})

watch(() => addItemForm.value.tipo, () => {
    addItemForm.value.id = null
    addItemForm.value.preco = null
    labelProdutoInsert.value = ''
})

const resumoCarrinho = computed(() => {
    const subtotal = store.carrinho.reduce((total, item) => total + item.subtotal, 0);
    const desconto = getValorDesconto.value;
    return {
        subtotal,
        desconto,
        total: (subtotal - desconto)
    };
});

clearCartVendas();
onMounted(() => {
    store.form.vendedorId = storeUi.usuarioLogged.id || null
})

watch(() => store.openModal, async (open, _, onCleanup) => {
    if (!open || store.form.id) return
    resetPagamentoVenda()
    tipoDocumentoFiscal.value = 'NENHUM'
    fiscalTypes.value = { nfe: false, nfce: false }

    let closed = false
    onCleanup(() => { closed = true })
    const config = await loadSaleFiscalConfig()
    if (config && !closed) {
        fiscalTypes.value = { nfe: config.nfeHabilitado, nfce: config.nfceHabilitado }
    }
}, { immediate: true })
</script>

<template>
    <ModalView content-class="operations-dialog" v-model:open="store.openModal" :title="store.form.id ? 'Editar Venda' : 'Criar Venda'"
        :description="description" size="5xl">
        <form @submit.prevent="submitFormularioVenda" class="space-y-4 px-4">
            <div class="grid grid-cols-12 gap-4">
                <div class="col-span-12 md:col-span-6">
                    <label class="block text-sm mb-1">Cliente</label>
                    <div class="flex items-center justify-center gap-2">
                        <Select2Ajax v-model="store.form.clienteId" class="w-full" url="/clientes/select2" linked-kind="cliente" linked-client-tab="vendas"
                            :allow-clear="true" />
                        <button type="button" @click="abrirCadastroClienteVenda"
                            class="bg-primary px-4 py-1.5 text-white rounded-md border border-border dark:border-border-dark flex justify-center items-center">+</button>
                    </div>
                </div>

                <div class="col-span-12 sm:col-span-6 md:col-span-3">
                    <label class="block text-sm mb-1">Data da Venda <span class="text-red-500">*</span></label>
                    <Calendarpicker v-model="store.form.data" :range="false" />
                </div>

                <div class="col-span-12 sm:col-span-6 md:col-span-3">
                    <label class="block text-sm mb-1">Status <span class="text-red-500">*</span></label>
                    <Select v-model="store.form.status" default-value="ORCAMENTO">
                        <SelectTrigger class="w-full bg-card dark:bg-card-dark">
                            <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ORCAMENTO">
                                Orçamento
                            </SelectItem>
                            <SelectItem value="ANDAMENTO">
                                Em andamento
                            </SelectItem>
                            <SelectItem value="FINALIZADO">
                                Finalizado
                            </SelectItem>
                            <SelectItem value="PENDENTE">
                                Pendente
                            </SelectItem>
                            <SelectItem value="CANCELADO">
                                Cancelado
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div class="col-span-12 sm:col-span-6"
                    :class="{ 'md:col-span-6': paymentMethod === 'CREDIARIO', 'md:col-span-3': paymentMethod !== 'CREDIARIO' }">
                    <label class="block text-sm mb-1">Vendedor <span class="text-red-500">*</span></label>
                    <Select2Ajax :disabled="(hasPermission(storeUi.usuarioLogged, 3, 'vendas:atribuir_vendedor') ? false : true)" required
                        v-model="store.form.vendedorId" class="w-full" url="/usuarios/select2" />
                </div>


                <div class="col-span-12 sm:col-span-6 md:col-span-2">
                    <label for="garantia" class="block text-sm mb-1">Garantia (dias)</label>
                    <NumberField v-model="store.form.garantia" class="bg-card dark:bg-card-dark" id="garantia"
                        :default-value="0" :min="0">
                        <NumberFieldContent>
                            <NumberFieldDecrement />
                            <NumberFieldInput placeholder="Ex.: 30" />
                            <NumberFieldIncrement />
                        </NumberFieldContent>
                    </NumberField>
                </div>

                <div class="col-span-12 sm:col-span-6 md:col-span-2">
                    <label for="tipo_desconto" class="block text-sm mb-1">Tipo <span
                            class="text-red-500">*</span></label>
                    <Select required v-model="store.tipoDesconto">
                        <SelectTrigger class="w-full bg-card dark:bg-card-dark">
                            <SelectValue placeholder="Desconto" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="PORCENTAGEM">
                                Porcentagem
                            </SelectItem>
                            <SelectItem value="VALOR">
                                Valor
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div class="col-span-12 sm:col-span-6 md:col-span-2">
                    <label for="input_desconto_venda_formulario" class="block text-sm mb-1">Desconto</label>
                    <Input inputmode="decimal" v-model="(store.form.desconto as string)" type="text" id="input_desconto_venda_formulario"
                        name="desconto" v-maska="moneyMaskOptions"
                        class="w-full p-2 rounded-md border bg-card dark:bg-card-dark border-border dark:border-border-dark"
                        placeholder="Ex: 1,99" />
                </div>
                <div v-if="!store.form.id" class="col-span-12 grid grid-cols-12 gap-4"
                    :class="{ 'md:col-span-12': paymentMethod === 'CREDIARIO', 'md:col-span-3': paymentMethod !== 'CREDIARIO' }">
                    <div class="col-span-12"
                        :class="{ 'md:col-span-4': paymentMethod === 'CREDIARIO', 'md:col-span-12': paymentMethod !== 'CREDIARIO' }">
                        <label class="block text-sm mb-1">Forma de pagamento <span class="text-red-500">*</span></label>
                        <Select v-model="paymentMethod">
                            <SelectTrigger class="w-full bg-card dark:bg-card-dark">
                                <SelectValue placeholder="Forma de pagamento" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                                <SelectItem value="PIX">PIX</SelectItem>
                                <SelectItem value="CARTAO">Cartão</SelectItem>
                                <SelectItem value="CREDIARIO">Crediário</SelectItem>
                                <SelectItem value="BOLETO">Boleto</SelectItem>
                                <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                                <SelectItem value="OUTRO">Outro</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <template v-if="paymentMethod === 'CREDIARIO'">
                        <div class="col-span-12 sm:col-span-6 md:col-span-4">
                            <label class="block text-sm mb-1">Parcelas <span class="text-red-500">*</span></label>
                            <Input placeholder="Ex.: 3" v-model.number="crediarioParcelas" type="number" min="1" max="36"
                                class="w-full p-2 rounded-md border bg-card dark:bg-card-dark border-border dark:border-border-dark" />
                        </div>
                        <div class="col-span-12 sm:col-span-6 md:col-span-4">
                            <label class="block text-sm mb-1">Data da 1ª parcela <span
                                    class="text-red-500">*</span></label>
                            <Calendarpicker v-model="crediarioPrimeiroVencimento" :range="false" />
                        </div>
                        <div class="col-span-12">
                            <div
                                class="rounded-md border border-border dark:border-border-dark bg-card dark:bg-card-dark p-3 text-sm flex items-center justify-between">
                                <span class="text-gray-600 dark:text-gray-400">
                                    <HandCoins class="inline w-4 h-4 mr-1" />
                                    {{ crediarioParcelas || 1 }}x de aproximadamente
                                </span>
                                <strong>{{ privateCurrency(valorParcelaCrediario) }}</strong>
                            </div>
                        </div>
                    </template>
                </div>
                <div v-if="!store.form.id && (fiscalTypes.nfe || fiscalTypes.nfce)" class="col-span-12 sm:col-span-6 md:col-span-3">
                    <label class="mb-1 block text-sm font-medium">Documento fiscal</label>
                    <Select v-model="tipoDocumentoFiscal">
                        <SelectTrigger class="w-full bg-card dark:bg-card-dark"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="NENHUM">Não emitir agora</SelectItem>
                            <SelectItem v-if="fiscalTypes.nfce" value="NFCE">NFC-e</SelectItem>
                            <SelectItem v-if="fiscalTypes.nfe" value="NFE">NF-e</SelectItem>
                        </SelectContent>
                    </Select>
                    <p class="mt-1 text-[11px] leading-4 text-muted-foreground">Emissão após salvar a venda.</p>
                </div>
            </div>
            <!-- Observações -->
            <div>
                <div class="mb-1 flex items-center justify-between gap-2">
                    <label class="block text-sm">Observações</label>
                    <IaTextAssistant v-model="store.form.observacoes"
                        contexto="Observações de uma venda em um sistema de gestão (ERP)."
                        title="Observações da venda com IA" />
                </div>
                <textarea v-model="store.form.observacoes" name="observacoes" id="input_observacoes_venda_formulario"
                    class="w-full p-2 rounded-md border bg-card dark:bg-card-dark border-border dark:border-border-dark"
                    rows="3" placeholder="Observações da venda..."></textarea>
            </div>

            <hr class="border-border dark:border-border-dark">

            <!-- Adição de produtos -->
            <div class="grid grid-cols-12 gap-4 items-end">
                <div class="col-span-12 sm:col-span-4 md:col-span-2">
                    <label class="block text-sm mb-1">Tipo</label>
                    <select v-model="addItemForm.tipo"
                        class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        <option value="PRODUTO">Produto</option>
                        <option value="COMBO">Combo</option>
                    </select>
                </div>
                <div class="col-span-12 sm:col-span-8 md:col-span-4">
                    <label class="block text-sm mb-1">{{ addItemForm.tipo === 'COMBO' ? 'Combo' : 'Variante' }} <span class="text-red-500">*</span></label>
                    <Select2Ajax v-model="addItemForm.id" v-model:label="labelProdutoInsert" class="w-full"
                        :url="addItemForm.tipo === 'COMBO' ? '/combos/opcoes' : '/produtos/select2'"
                        :params="addItemForm.tipo === 'COMBO' ? [{ key: 'canal', value: 'VENDA' }] : [{ key: 'withStock', value: true }]"
                        :allow-clear="true" />
                </div>

                <div class="col-span-12 sm:col-span-4 md:col-span-2">
                    <label for="quantidade_carrinho_adicionar" class="block text-sm mb-1">Quantidade <span
                            class="text-red-500">*</span></label>
                    <NumberField v-model="addItemForm.quantidade" class="bg-card dark:bg-card-dark"
                        id="quantidade_carrinho_adicionar" :default-value="1" :min="1" :max="maxQuantidadeAdd">
                        <NumberFieldContent>
                            <NumberFieldDecrement />
                            <NumberFieldInput placeholder="1" />
                            <NumberFieldIncrement />
                        </NumberFieldContent>
                    </NumberField>
                </div>

                <div class="col-span-12 sm:col-span-8 md:col-span-2">
                    <label class="block text-sm mb-1">Preço <span class="text-red-500">*</span></label>
                    <Input inputmode="decimal" v-model="(addItemForm.preco as number)" :disabled="!ableAdd" type="text"
                        placeholder="R$ 0,00" v-maska="moneyMaskOptions" id="input_preco_venda_formulario"
                        class="w-full p-2 rounded-md border bg-card dark:bg-card-dark border-border dark:border-border-dark" />
                </div>

                <div class="col-span-12 sm:col-span-4 md:col-span-2">
                    <Button type="button" :disabled="!ableAdd" @click="addToCartVendas" class="text-white w-full">
                        <i class="fa-solid fa-cart-plus"></i>
                        Adicionar
                    </Button>
                </div>
            </div>

            <!-- Tabela de itens -->
            <div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-lg font-medium mb-2">Itens da Venda</h3>
                    <div class="flex gap-2">
                        <button :disabled="store.carrinho.length === 0" @click="store.openModalPropor = true"
                            type="button"
                            class="text-sm text-white py-1 px-2 mb-2 rounded bg-emerald-500 dark:bg-emerald-800 dark:text-gray-200 disabled:opacity-50 flex items-center">
                            <HandCoins class="mr-1 w-4 h-4" /> Propor
                        </button>
                        <button :disabled="store.carrinho.length === 0" @click="clearCart" type="button"
                            class="text-sm text-white py-1 px-2 mb-2 rounded bg-red-500 dark:bg-red-800 disabled:opacity-50 dark:text-gray-200 flex items-center">
                            <Trash class="mr-1 w-4 h-4" /> Limpar
                        </button>
                    </div>
                </div>
                <div class="relative overflow-x-auto rounded-sm">
                    <div class="grid grid-cols-12 gap-4">
                        <!-- Lista do carrinho -->
                        <div id="lista-carrinho-vendas" class="col-span-12 lg:col-span-8 space-y-2">
                            <div v-if="store.carrinho.length === 0"
                                class="p-3 text-center border text-gray-500 bg-white dark:bg-gray-900 rounded-md">
                                Nenhum item adicionado
                            </div>
                            <div v-else v-for="item in store.carrinho" :key="item.id"
                                class="flex justify-between items-center bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-md p-2 shadow-sm">
                                <div class="flex flex-col text-sm">
                                    <span class="font-medium text-gray-800 dark:text-gray-200">{{ item.produto }}</span>
                                    <span class="text-gray-500 dark:text-gray-400">Qtd: {{ item.quantidade }}</span>
                                </div>
                                <div class="flex items-center">
                                    <div class="flex flex-col text-right text-sm">
                                        <span class="text-gray-800 text-md dark:text-gray-200">
                                            {{ privateCurrency(item.subtotal) }}</span>
                                        <span class="font-medium text-xs text-gray-600 dark:text-gray-400">
                                            {{ privateCurrency(item.preco) }}</span>
                                    </div>
                                    <button type="button" @click="removeFromCartVendas(item.id, item.tipo)"
                                        class="ml-3 text-red-900 bg-red-200 dark:text-red-100 dark:bg-red-800 p-2 rounded-sm">
                                        <Trash class="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Total do carrinho -->
                        <div id="resumo-carrinho-vendas"
                            class="col-span-12 lg:col-span-4 bg-white dark:bg-gray-900 border rounded-md p-4 shadow-sm">
                            <h3 class="text-lg font-semibold mb-2 text-gray-800 dark:text-gray-200">Resumo da venda</h3>
                            <div class="flex justify-between text-sm text-gray-700 dark:text-gray-300">
                                <span>Desconto:</span>
                                <span id="desconto-total-carrinho">
                                    {{ privateCurrency(resumoCarrinho.desconto || 0) }}
                                </span>
                            </div>
                            <div class="flex justify-between text-sm text-gray-700 dark:text-gray-300">
                                <span>Subtotal:</span>
                                <span id="subtotal-carrinho-vendas">
                                    {{ privateCurrency(resumoCarrinho.subtotal || 0) }}
                                </span>
                            </div>
                            <div class="flex justify-between font-semibold text-md text-gray-700 dark:text-gray-300">
                                <span>Total:</span>
                                <span id="total-carrinho-vendas">
                                    {{ privateCurrency(resumoCarrinho.total || 0) }}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="secondary" @click="store.openModal = false">
                    Fechar
                </Button>
                <Button :disabled="store.carrinho.length === 0" class="text-white" type="submit">
                    Registrar
                </Button>
            </div>
        </form>
    </ModalView>
</template>
