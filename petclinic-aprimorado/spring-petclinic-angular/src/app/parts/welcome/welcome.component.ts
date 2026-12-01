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

import {PreferencesService} from '../preferences.service';
import {Component, DestroyRef, OnInit, inject, signal, computed} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {Observable, catchError, forkJoin, map, of, timeout} from 'rxjs';
import {environment} from '../../../environments/environment';
import {Owner} from '../../owners/owner';
import {Pet} from '../../pets/pet';
import {Vet} from '../../vets/vet';
import {Specialty} from '../../specialties/specialty';
import {PetType} from '../../pettypes/pettype';
import {Visit} from '../../visits/visit';

type ClinicData = {
  owners: Owner[] | null;
  pets: Pet[] | null;
  vets: Vet[] | null;
  specialties: Specialty[] | null;
  petTypes: PetType[] | null;
  visits: Visit[] | null;
};

@Component({
  selector: 'app-welcome',
  standalone: false,
  templateUrl: './welcome.component.html',
  styleUrls: ['./welcome.component.css']
})
export class WelcomeComponent implements OnInit {
  readonly prefs = inject(PreferencesService);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  readonly loading = signal(true);
  readonly data = signal<ClinicData>({owners: null, pets: null, vets: null, specialties: null, petTypes: null, visits: null});
  readonly selectedOwnerId = signal<number | null>(null);
  readonly refreshedAt = signal<Date | null>(null);
  readonly unavailable = computed(() => Object.values(this.data()).some(value => value === null));
  readonly metrics = computed(() => [
    {label: this.prefs.text('Total Owners','Proprietários'), value: this.data().owners?.length ?? null, icon: 'bi-people-fill', link: '/owners', hint: this.prefs.text('Manage owners','Gerenciar proprietários')},
    {label: this.prefs.text('Total Pets','Animais'), value: this.data().pets?.length ?? null, icon: 'bi-heart-fill', link: '/owners', hint: this.prefs.text('Pets by owner','Animais por proprietário')},
    {label: this.prefs.text('Veterinarians','Veterinários'), value: this.data().vets?.length ?? null, icon: 'bi-person-badge-fill', link: '/vets', hint: this.prefs.text('Manage veterinarians','Gerenciar veterinários')},
    {label: this.prefs.text('Specialties','Especialidades'), value: this.data().specialties?.length ?? null, icon: 'bi-list-ul', link: '/specialties', hint: this.prefs.text('Manage specialties','Gerenciar especialidades')}
  ]);
  readonly owners = computed(() => [...(this.data().owners ?? [])].sort((a, b) =>
    `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`)));
  readonly petDistribution = computed(() => {
    const pets = this.data().pets ?? [];
    const counts = new Map<string, number>();
    for (const pet of pets) {
      const name = pet.type?.name || 'Unknown';
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return Array.from(counts, ([name, count]) => ({name, count, percent: pets.length ? count * 100 / pets.length : 0}))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });
  readonly coveredSpecialties = computed(() => {
    const vets = this.data().vets;
    if (vets === null) return null;
    const ids = new Set<number>();
    for (const vet of vets) for (const specialty of vet.specialties ?? []) ids.add(specialty.id);
    return ids.size;
  });

  readonly recentVisits = computed(() => [...(this.data().visits ?? [])].sort((a,b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id).slice(0,5).map(visit => {
    const pet = (this.data().pets ?? []).find(p => p.id === (visit.petId ?? visit.pet?.id));
    return {visit, petName: pet?.name ?? visit.pet?.name ?? '—', ownerId: pet?.ownerId ?? pet?.owner?.id};
  }));

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    forkJoin({
      owners: this.readList<Owner>('owners'),
      pets: this.readList<Pet>('pets'),
      vets: this.readList<Vet>('vets'),
      specialties: this.readList<Specialty>('specialties'),
      petTypes: this.readList<PetType>('pettypes'),
      visits: this.readList<Visit>('visits')
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(data => {
      this.data.set(data);
      if (!data.owners?.some(owner => owner.id === this.selectedOwnerId())) this.selectedOwnerId.set(null);
      this.refreshedAt.set(new Date());
      this.loading.set(false);
    });
  }

  private readList<T>(path: string): Observable<T[] | null> {
    return this.http.get<T[]>(environment.REST_API_URL + path).pipe(
      timeout(12000),
      map(items => Array.isArray(items) ? items : null),
      catchError((error: unknown) => of(error instanceof HttpErrorResponse && error.status === 404 && error.error == null ? [] : null))
    );
  }
}
