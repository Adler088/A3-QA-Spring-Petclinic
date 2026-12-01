import {Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {finalize, timeout} from 'rxjs';
import {AuthService} from './auth.service';

type AccountMode = 'login' | 'register' | 'reset';

@Component({selector:'app-login', standalone:false, templateUrl:'./login.component.html', styleUrls:['./login.component.css']})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  username = '';
  password = '';
  confirmation = '';
  recoveryCode = '';
  mode = signal<AccountMode>('login');
  firstAccount = signal(false);
  visible = signal(false);
  busy = signal(false);
  error = signal('');
  issuedCode = signal('');
  notice = signal('');
  constructor() {
    this.auth.setup().subscribe({next: info => this.firstAccount.set(info.firstAccount), error: () => {}});
  }
  changeMode(mode: AccountMode) {
    if (this.busy()) return;
    this.issuedCode.set('');
    this.mode.set(mode);
    this.password = '';
    this.confirmation = '';
    this.recoveryCode = '';
    this.visible.set(false);
    this.error.set('');
    this.notice.set('');
    if (mode === 'register') this.auth.setup().subscribe({next: info => this.firstAccount.set(info.firstAccount), error: () => {}});
  }
  submit() {
    if (this.busy() || !this.username.trim() || !this.password) return;
    const mode = this.mode();
    const username = this.username.trim().toLowerCase();
    if (mode !== 'login') {
      if (!/^[a-z0-9_.-]{3,20}$/.test(username)) { this.error.set('Use 3–20 letters, numbers, periods, underscores or hyphens.'); return; }
      if (this.password.length < 6 || new TextEncoder().encode(this.password).length > 72 || !this.password.trim()) { this.error.set('Use at least 6 characters.'); return; }
      if (this.password !== this.confirmation) { this.error.set('Passwords do not match.'); return; }
    }
    this.busy.set(true); this.error.set(''); this.notice.set('');
    const done = () => {this.busy.set(false); this.password = ''; this.confirmation = ''; this.recoveryCode = '';};
    if (mode === 'login') {
      this.auth.login(username, this.password).pipe(timeout(15000), finalize(done)).subscribe({
        next: ok => {if (ok) this.router.navigate(['/welcome']); else this.error.set('Unable to establish a session. Try again.');},
        error: err => this.error.set(err.status === 401 ? 'Invalid username or password.' : 'Unable to sign in. Check the server connection and try again.')
      });
      return;
    }
    const request = mode === 'register' ? this.auth.register(username, this.password) : this.auth.reset(username, this.recoveryCode.trim(), this.password);
    request.pipe(timeout(15000), finalize(done)).subscribe({
      next: result => {
        this.mode.set('login');
        this.firstAccount.set(false);
        this.visible.set(false);
        this.issuedCode.set(result.recoveryCode);
        this.notice.set(mode === 'reset' ? 'Password changed. Sign in with your new password.' : 'Account created. You can sign in now.');
      },
      error: err => this.error.set(err.status === 409 ? 'Username is already registered.' : err.status === 403 ? 'Request could not be verified. Refresh and try again.' : err.status === 400 ? 'Check the entered information and recovery code.' : 'Unable to complete the request. Check the server connection.')
    });
  }
}
