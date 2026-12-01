import {Component, inject, signal} from '@angular/core';
import {AuthService} from '../auth/auth.service';
import {PreferencesService} from './preferences.service';
import {Router, ActivatedRoute} from '@angular/router';
import {FeedbackService} from '../auth/feedback.service';
import {finalize, timeout} from 'rxjs';

@Component({selector:'app-account-pages', standalone:false, templateUrl:'./account-pages.component.html'})
export class AccountPagesComponent {
  readonly auth = inject(AuthService);
  readonly prefs = inject(PreferencesService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private feedback = inject(FeedbackService);
  readonly about = this.route.snapshot.data['about'] === true;
  readonly busy = signal(false);
  readonly error = signal('');
  current = ''; password = ''; repeat = '';
  changePassword() {
    if (this.busy()) return;
    if (this.password !== this.repeat || this.password.length < 6 || !this.password.trim() || new TextEncoder().encode(this.password).length > 72) {
      this.error.set(this.prefs.text('Use at least six characters and matching passwords.', 'Use pelo menos seis caracteres e senhas iguais.')); return;
    }
    this.error.set(''); this.busy.set(true);
    this.auth.changePassword(this.current,this.password).pipe(timeout(12000),finalize(() => this.busy.set(false))).subscribe({
      next: () => {this.current = this.password = this.repeat = ''; this.auth.account.set(null); this.feedback.show('Password changed. Sign in again.'); this.router.navigate(['/login']);},
      error: () => this.error.set(this.prefs.text('Unable to change password. Verify your current password.', 'Não foi possível alterar a senha. Confira a senha atual.'))
    });
  }
}
