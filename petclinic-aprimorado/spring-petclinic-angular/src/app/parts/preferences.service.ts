import {Injectable, signal} from '@angular/core';

@Injectable({providedIn: 'root'})
export class PreferencesService {
  readonly dark = signal(false);
  readonly language = signal<'en' | 'pt'>('en');
  constructor() {
    try { this.dark.set(localStorage.getItem('pc-theme') === 'dark'); this.language.set(localStorage.getItem('pc-language') === 'pt' ? 'pt' : 'en'); } catch {}
    this.apply();
  }
  setDark(value: boolean) { this.dark.set(value); this.apply(); }
  setLanguage(value: string) { this.language.set(value === 'pt' ? 'pt' : 'en'); this.apply(); }
  private apply() {
    document.documentElement.setAttribute('data-bs-theme', this.dark() ? 'dark' : 'light');
    document.documentElement.classList.toggle('pc-dark', this.dark());
    try { localStorage.setItem('pc-theme', this.dark() ? 'dark' : 'light'); localStorage.setItem('pc-language', this.language()); } catch {}
  }
  text(en: string, pt: string) { return this.language() === 'pt' ? pt : en; }
}
