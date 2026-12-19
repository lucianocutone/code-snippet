import { Injectable, inject, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export const LANGUAGES = ['it', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
const STORAGE_KEY = 'devvault_lang';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly translate = inject(TranslateService);
  readonly current = signal<Language>('it');

  /** Imposta italiano di default (fallback inglese) e ripristina la scelta salvata. */
  init(): void {
    this.translate.setFallbackLang('en');
    const saved = localStorage.getItem(STORAGE_KEY);
    this.use(LANGUAGES.find((l) => l === saved) ?? 'it');
  }

  use(lang: Language): void {
    this.translate.use(lang);
    this.current.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }
}
