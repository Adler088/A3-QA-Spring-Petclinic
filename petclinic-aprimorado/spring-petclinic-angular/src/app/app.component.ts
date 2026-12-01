/*
 *
 *  * Copyright 2016-2017 the original author or authors.
 *  *
 *  * Licensed under the Apache License, Version 2.0 (the "License");
 *  * you may not use this file except in compliance with the License.
 *  * You may obtain a copy of the License at
 *  *
 *  *      http://www.apache.org/licenses/LICENSE-2.0
 *  *
 *  * Unless required by applicable law or agreed to in writing, software
 *  * distributed under the License is distributed on an "AS IS" BASIS,
 *  * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  * See the License for the specific language governing permissions and
 *  * limitations under the License.
 *
 */

/**
 * @author Vitaliy Fedoriv
 */

import {Component, inject, signal, DestroyRef, effect} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {timer, switchMap, catchError, of, timeout, map} from 'rxjs';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {PreferencesService} from './parts/preferences.service';
import {Router} from '@angular/router';
import {AuthService} from './auth/auth.service';
import {FeedbackService} from './auth/feedback.service';

@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly feedback = inject(FeedbackService);
  private router = inject(Router);
  readonly prefs = inject(PreferencesService);
  readonly online = signal<boolean | null>(null);
  readonly profileOpen = signal(false);
  private http = inject(HttpClient);
  constructor() {
    const destroy = inject(DestroyRef);
    effect(onCleanup => {
      if (!this.auth.account()) { this.online.set(null); return; }
      const check = timer(0, 20000).pipe(switchMap(() => this.http.get('/petclinic/api/auth/me').pipe(timeout(5000), map(() => true), catchError(() => of(false)))), takeUntilDestroyed(destroy)).subscribe(value => this.online.set(value));
      onCleanup(() => check.unsubscribe());
    });
  }
  signOut() {
    this.profileOpen.set(false);
    this.auth.logout().subscribe({next: () => this.router.navigate(['/login']), error: () => this.feedback.show('Unable to sign out. Try again.', true)});
  }

}
