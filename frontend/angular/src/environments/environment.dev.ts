import type { Environment } from './environment.model';

// Sviluppo locale: le chiamate passano dal proxy (proxy.conf.json) verso Spring Boot su :8080.
export const environment: Environment = {
  name: 'dev',
  production: false,
  apiUrl: '',
};
