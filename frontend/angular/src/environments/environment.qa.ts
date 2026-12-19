import type { Environment } from './environment.model';

// QA: URL segnaposto, da sostituire con quello reale.
export const environment: Environment = {
  name: 'qa',
  production: false,
  apiUrl: 'https://qa.devvault.example.com',
};
