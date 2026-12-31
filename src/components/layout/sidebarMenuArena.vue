<template>
    <div class="text-sidebar-foreground max-h-[calc(100vh-13.5rem)] md:max-h-[calc(100vh-9rem)] overflow-auto hidden_scrollbar">
        <div v-for="(item, index) in menu" :key="index" class="space-y-4">
            <!-- Divisor -->
            <div v-if="item.divisor" v-show="item.show !== false" class="flex items-center mt-2">
                <div class="flex-grow border-t border-sidebar-foreground/20"></div>
                <span class="mx-4 text-current text-xs uppercase">
                    {{ item.nome }}
                </span>
                <div class="flex-grow border-t border-sidebar-foreground/20"></div>
            </div>

            <!-- Dropdown -->
            <div v-else-if="item.children && item.children.length" v-show="item.show !== false"
                class="mb-1 cursor-pointer mt-2 rounded-xl border-sidebar-foreground/20">
                <button @click="toggleDropdown(item.nome)"
                    class="dropdown-toggle w-full flex items-center bg-sidebar-foreground/5 justify-between px-4 py-2 text-left cursor-pointer rounded-xl"
                    :class="{ 'rounded-b-none': openDropdowns.includes(item.nome) }">
                    <div class="flex items-center space-x-3">
                        <i v-if="typeof item.icone === 'string'"
                            :class="[item.icone, 'text-current']"></i>
                        <component v-else :is="item.icone" :class="['w-5 h-5', 'text-current']">
                        </component>
                        <span class="text-current">{{ item.nome }}</span>
                    </div>
                    <svg class="dropdown-arrow w-4 h-4 transition-transform duration-200 text-current"
                        :class="{ 'rotate-90': openDropdowns.includes(item.nome) }" fill="none" stroke="currentColor"
                        viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                    </svg>
                </button>

                <div v-show="openDropdowns.includes(item.nome)"
                    class="dropdown-content flex flex-col p-1 gap-1 bg-sidebar-foreground/5 rounded-b-xl">
                    <router-link v-for="(child, i) in item.children" :key="i" :to="child.link || 'javascript:void(0)'"
                        v-show="child.show !== false" :class="[
                            'flex items-center p-2 text-current pl-4 hover:bg-primary/10 hover:text-primary cursor-pointer rounded-xl',
                            route.path === child.link && 'bg-primary/15 text-primary'
                        ]">
                        <i v-if="typeof child.icone === 'string'"
                            :class="[child.icone, 'mr-2', 'text-current']"></i>
                        <component v-else :is="child.icone"
                            :class="['mr-2 w-5 h-5', 'text-current']">
                        </component>
                        <span class="truncate">
                            {{ child.nome }}
                        </span>
                    </router-link>
                </div>
            </div>

            <!-- Link normal -->
            <router-link
                class="cursor-pointer border-sidebar-foreground/20 mt-2 hover:bg-primary/10 hover:text-primary text-current p-2 rounded-xl flex items-center"
                :class="[route.path === item.link ? 'bg-primary/15 text-primary' : 'bg-sidebar-foreground/5']" v-else
                v-show="item.show !== false" :to="item.link || 'javascript:void(0)'">
                <i v-if="typeof item.icone === 'string'"
                    :class="[item.icone, 'px-2', 'text-current']"></i>
                <component v-else :is="item.icone" :class="['ml-2 mr-3 w-5 h-5', 'text-current']">
                </component>
                {{ item.nome }}
            </router-link>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { SidebarMenuType } from '@/types/sidebar'
import { ref } from 'vue'
import { useRoute } from 'vue-router';

defineProps<{ menu: SidebarMenuType[] }>()
const route = useRoute()

const openDropdowns = ref<string[]>([])
const toggleDropdown = (id: string) => {
    const index = openDropdowns.value.indexOf(id)
    if (index !== -1) {
        openDropdowns.value.splice(index, 1) // fecha se já estiver aberto
    } else {
        openDropdowns.value.push(id) // abre se estiver fechado
    }
}
</script>

<style scoped>
.hidden_scrollbar {
    overflow: auto;
    /* ou scroll, conforme sua necessidade */
    scrollbar-width: none;
    /* Firefox */
    -ms-overflow-style: none;
    /* IE e Edge antigo */
}
</style>
