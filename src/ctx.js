import { createContext } from 'react';
// refresh(): recalcula los pendientes por sincronizar. tick: cambia cuando llegan avisos nuevos.
export const AppCtx = createContext({ refresh: () => {}, tick: 0 });
