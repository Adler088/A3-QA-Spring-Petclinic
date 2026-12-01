import {AccountPagesComponent} from './parts/account-pages.component';
import {LoginComponent} from './auth/login.component';
import {authGuard, adminGuard} from './auth/auth.guard';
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

import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {PageNotFoundComponent} from './parts/page-not-found/page-not-found.component';
import {WelcomeComponent} from './parts/welcome/welcome.component';

const appRoutes: Routes = [
  {path: 'login', component: LoginComponent},
  {path: 'welcome', canActivate: [authGuard], component: WelcomeComponent},
  {path: '', canActivate: [authGuard], component: WelcomeComponent},
  {path: 'profile', canActivate: [authGuard], component: AccountPagesComponent},
  {path: 'about', canActivate: [authGuard], component: AccountPagesComponent, data: {about: true}},
  {path: '**', canActivate: [authGuard], component: PageNotFoundComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(appRoutes, {})],
  exports: [RouterModule]
})

export class AppRoutingModule {
}
