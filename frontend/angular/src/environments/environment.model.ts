export interface Environment {
  name: 'dev' | 'qa' | 'prod';
  production: boolean;
  /** Base URL delle API, senza slash finale. Vuoto = stesso origin (proxy di sviluppo). */
  apiUrl: string;
}
