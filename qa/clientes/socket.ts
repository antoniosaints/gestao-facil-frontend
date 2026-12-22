// Transporte inerte: a prévia nunca conecta à API nem ao socket real.
const socket = { on() {}, off() {}, emit() {}, connected: false }
export const getSocket = () => socket
export const entrarNaConta = () => {}
export const sairDaConta = () => {}
export const disconnectSocket = () => {}
export const updateVendasTable = () => {}
