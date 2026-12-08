/** In-memory examples, independent of authenticated business APIs and browser persistence. */
export const DEMO_BUSINESSES = Object.freeze([
  { code: 'GYM', label: 'Gimnasio', activity: 'Entrenamiento funcional' },
  { code: 'CROSSFIT', label: 'CrossFit', activity: 'Sesión de CrossFit' },
  { code: 'PILATES', label: 'Pilates', activity: 'Pilates de suelo' },
  { code: 'YOGA', label: 'Yoga', activity: 'Práctica de yoga' },
  { code: 'DANCE', label: 'Danza', activity: 'Clase de danza' },
  { code: 'MARTIAL_ARTS', label: 'Artes marciales', activity: 'Técnica y movilidad' },
]);

export interface DemoWorkspace {
  businessCode: string;
  members: Array<{ id: string; name: string; membership: string }>;
  reservations: string[];
  waitingList: string[];
  capacity: number;
  order: 'EMPTY' | 'PENDING' | 'READY' | 'COLLECTED' | 'CANCELLED';
  notice: string;
}

export function createDemoWorkspace(businessCode = 'GYM'): DemoWorkspace {
  if (!DEMO_BUSINESSES.some(type => type.code === businessCode)) throw new Error('Selecciona un negocio de la demostración.');
  return { businessCode, members: [
    { id: 'sample-1', name: 'Socio de ejemplo 1', membership: 'Membresía vigente' },
    { id: 'sample-2', name: 'Socio de ejemplo 2', membership: 'Pendiente de renovación' },
    { id: 'sample-3', name: 'Socio de ejemplo 3', membership: 'Membresía vigente' },
    { id: 'sample-4', name: 'Socio de ejemplo 4', membership: 'Membresía vigente' },
  ], reservations: ['sample-1'], waitingList: [], capacity: 2, order: 'EMPTY', notice: 'Espacio de ejemplo listo para explorar.' };
}

export function reserveDemoClass(state: DemoWorkspace, memberId: string): DemoWorkspace {
  const member = state.members.find(member => member.id === memberId);
  if (!member) throw new Error('Selecciona un participante de ejemplo.');
  if (member.membership !== 'Membresía vigente') return { ...state, notice: 'Este participante de ejemplo debe renovar su membresía antes de reservar.' };
  if (state.reservations.includes(memberId) || state.waitingList.includes(memberId)) return { ...state, notice: 'Este participante ya está en la clase o en espera.' };
  return state.reservations.length < state.capacity
    ? { ...state, reservations: [...state.reservations, memberId], notice: 'Reserva de ejemplo registrada.' }
    : { ...state, waitingList: [...state.waitingList, memberId], notice: 'Clase completa. Participante añadido a la lista de espera de ejemplo.' };
}

export function cancelDemoReservation(state: DemoWorkspace, memberId: string): DemoWorkspace {
  if (state.reservations.includes(memberId)) {
    const [next, ...waiting] = state.waitingList;
    return { ...state, reservations: [...state.reservations.filter(id => id !== memberId), ...(next ? [next] : [])], waitingList: waiting,
      notice: next ? 'Reserva cancelada. El primer participante en espera ocupa el cupo de ejemplo.' : 'Reserva de ejemplo cancelada.' };
  }
  return { ...state, waitingList: state.waitingList.filter(id => id !== memberId), notice: 'Participante retirado de la espera de ejemplo.' };
}

const ORDER_TRANSITIONS: Record<DemoWorkspace['order'], DemoWorkspace['order'][]> = {
  EMPTY: ['PENDING'], PENDING: ['READY', 'CANCELLED'], READY: ['COLLECTED'], COLLECTED: [], CANCELLED: ['PENDING'],
};

export function advanceDemoOrder(state: DemoWorkspace, next: DemoWorkspace['order']): DemoWorkspace {
  if (!ORDER_TRANSITIONS[state.order].includes(next)) throw new Error('Este cambio no está disponible para el pedido de ejemplo.');
  return { ...state, order: next, notice: 'Estado de ejemplo actualizado. No se ha procesado ningún pago ni pedido real.' };
}
