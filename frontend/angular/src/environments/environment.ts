import type { Environment } from './environment.model';

// Valori di default. In build, angular.json sostituisce questo file con la variante dell'ambiente.
export const environment: Environment = {
  name: 'dev',
  production: false,
  apiUrl: '',
};
