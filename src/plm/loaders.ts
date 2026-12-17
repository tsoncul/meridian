// Stable module-level loaders (fixed identities) so usePlm can be primed for SSR/tests.
import { dbConnector } from './dbConnector';

export const loadSnapshot = () => dbConnector.getSnapshot();
export const loadSystems = () => dbConnector.listSystems({ kind: 'latest' });
export const loadCns = () => dbConnector.listCns();
export const loadDocs = () => dbConnector.listDocs();
