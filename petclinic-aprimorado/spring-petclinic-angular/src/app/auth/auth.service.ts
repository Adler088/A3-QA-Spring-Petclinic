import {Injectable, inject, signal} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {catchError, map, of, switchMap, tap, timeout} from 'rxjs';
import {environment} from '../../environments/environment';

export interface ClinicAccount { username: string; admin: boolean; }
@Injectable({providedIn: 'root'})
export class AuthService {
  private http = inject(HttpClient);
  private base = environment.REST_API_URL + 'auth/';
  readonly account = signal<ClinicAccount | null>(null);
  check() {
    return this.http.get<ClinicAccount>(this.base + 'me').pipe(timeout(8000), tap(user => this.account.set(user)), map(() => true), catchError(() => { this.account.set(null); return of(false); }));
  }
  login(username: string, password: string) {
    return this.http.post<void>(this.base + 'login', new HttpParams().set('username', username).set('password', password)).pipe(switchMap(() => this.check()));
  }
  setup() { return this.http.get<{firstAccount: boolean}>(this.base + 'setup').pipe(timeout(8000)); }
  register(username: string, password: string) {
    return this.http.post<{recoveryCode: string; admin: boolean}>(this.base + 'register', {username, password});
  }
  reset(username: string, recoveryCode: string, password: string) {
    return this.http.post<{recoveryCode: string}>(this.base + 'reset', {username, recoveryCode, password});
  }
  changePassword(currentPassword: string, password: string) {
    return this.http.post<void>(this.base + 'password', {currentPassword, password});
  }
  logout() {
    return this.http.post<void>(this.base + 'logout', {}).pipe(tap(() => this.account.set(null)));
  }
}
