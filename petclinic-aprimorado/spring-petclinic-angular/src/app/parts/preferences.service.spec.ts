import {PreferencesService} from './preferences.service';

describe('PreferencesService', () => {
  afterEach(() => { localStorage.removeItem('pc-theme'); localStorage.removeItem('pc-language'); document.documentElement.classList.remove('pc-dark'); document.documentElement.removeAttribute('data-bs-theme'); });
  it('restores the saved theme and language', () => {
    const prefs = new PreferencesService();
    prefs.setDark(true); prefs.setLanguage('pt');
    const restored = new PreferencesService();
    expect(restored.dark()).toBe(true);
    expect(restored.text('Home','Início')).toBe('Início');
    expect(document.documentElement.classList.contains('pc-dark')).toBe(true);
  });
});
