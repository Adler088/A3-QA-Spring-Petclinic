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

import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {RouterModule, provideRouter} from '@angular/router';
import {environment} from '../../../environments/environment';
import {WelcomeComponent} from './welcome.component';

describe('WelcomeComponent', () => {
  let component: WelcomeComponent;
  let fixture: ComponentFixture<WelcomeComponent>;
  let http: HttpTestingController;
  const base = environment.REST_API_URL;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [WelcomeComponent],
      imports: [CommonModule, FormsModule, RouterModule],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(WelcomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function respond(overrides: Record<string, unknown[]> = {}): void {
    for (const path of ['owners', 'pets', 'vets', 'specialties', 'pettypes', 'visits']) {
      http.expectOne(base + path).flush(overrides[path] ?? []);
    }
  }

  it('loads actual totals and preserves the original pets image', () => {
    respond({owners: [{id: 1}], pets: [{id: 1}, {id: 2}], vets: [{id: 1}], specialties: [{id: 1}, {id: 2}]});
    fixture.detectChanges();
    expect(component.loading()).toBe(false);
    expect(component.metrics().map(metric => metric.value)).toEqual([1, 2, 1, 2]);
    expect(fixture.nativeElement.querySelector('img.welcome-pets').getAttribute('src')).toBe('./assets/images/pets.png');
  });

  it('distinguishes a failed request from valid empty records', () => {
    http.expectOne(base + 'owners').flush('Unavailable', {status: 503, statusText: 'Service Unavailable'});
    for (const path of ['pets', 'vets', 'specialties', 'pettypes', 'visits']) http.expectOne(base + path).flush([]);
    fixture.detectChanges();
    expect(component.metrics()[0].value).toBeNull();
    expect(component.metrics()[1].value).toBe(0);
    expect(component.unavailable()).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
  });

  it('handles the legacy API empty-list 404 response', () => {
    http.expectOne(base + 'owners').flush(null, {status: 404, statusText: 'Not Found'});
    for (const path of ['pets', 'vets', 'specialties', 'pettypes', 'visits']) http.expectOne(base + path).flush([]);
    expect(component.metrics()[0].value).toBe(0);
    expect(component.unavailable()).toBe(false);
  });

  it('groups pets by type and counts distinct veterinarian specialties', () => {
    respond({pets: [{type: {name: 'dog'}}, {type: {name: 'cat'}}, {type: {name: 'dog'}}], vets: [{specialties: [{id: 2}]}, {specialties: [{id: 2}, {id: 3}]}]});
    expect(component.petDistribution().map(({name, count}) => [name, count])).toEqual([['dog', 2], ['cat', 1]]);
    expect(component.coveredSpecialties()).toBe(2);
  });

  it('sorts recent visits and resolves the pet from actual records', () => {
    respond({pets: [{id: 7, name: 'Leo', ownerId: 2}], visits: [{id: 1, date: '2024-01-01', petId: 7}, {id: 2, date: '2024-02-01', petId: 7}]});
    expect(component.recentVisits().map(row => row.visit.id)).toEqual([2, 1]);
    expect(component.recentVisits()[0].petName).toBe('Leo');
    expect(component.recentVisits()[0].ownerId).toBe(2);
  });

  it('opens add pet with a valid owner and clears a removed owner on refresh', () => {
    respond({owners: [{id: 7, firstName: 'Sam', lastName: 'Lee'}]});
    component.selectedOwnerId.set(7);
    fixture.detectChanges();
    const link = fixture.nativeElement.querySelector('.owner-picker a');
    expect(link.getAttribute('href')).toContain('/owners/7/pets/add');
    component.refresh();
    respond();
    fixture.detectChanges();
    expect(component.selectedOwnerId()).toBeNull();
    expect(fixture.nativeElement.querySelector('.owner-picker button').disabled).toBe(true);
  });
});
