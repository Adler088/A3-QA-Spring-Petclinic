import {exportCsv} from '../../parts/csv-export';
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

import {ChangeDetectorRef, Component, inject, OnInit} from '@angular/core';
import {OwnerService} from '../owner.service';
import {Owner} from '../owner';
import {Router} from '@angular/router';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-owner-list',
  standalone: false,
  templateUrl: './owner-list.component.html',
  styleUrls: ['./owner-list.component.css']
})
export class OwnerListComponent implements OnInit {
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  errorMessage = '';
  lastName = '';
  searchTerm = '';
  owners: Owner[] = [];
  filteredOwners: Owner[] = [];
  isOwnersDataReceived = false;
  currentPage = 1;
  pageSize = 10;

  constructor(private router: Router, private ownerService: OwnerService) {}

  ngOnInit() {
    this.loadOwners();
  }

  loadOwners() {
    this.errorMessage = '';
    this.isOwnersDataReceived = false;
    this.ownerService.getOwners().pipe(
      finalize(() => {
        this.isOwnersDataReceived = true;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe({
      next: owners => {
        this.owners = owners || [];
        this.applyFilters();
      },
      error: () => {
        this.errorMessage = 'Unable to load owners. Check the API connection and try again.';
        this.owners = [];
        this.applyFilters();
      }
    });
  }

  sortKey: 'name' | 'city' | 'telephone' = 'name';
  sortAscending = true;
  sortBy(key: 'name' | 'city' | 'telephone') {
    this.sortAscending = this.sortKey === key ? !this.sortAscending : true;
    this.sortKey = key;
    this.applyFilters();
  }
  applyFilters() {
    const term = this.searchTerm.trim().toLocaleLowerCase();
    this.filteredOwners = this.owners.filter(owner =>
      [`${owner.firstName} ${owner.lastName}`, owner.firstName, owner.lastName, owner.city, owner.telephone, owner.address]
        .some(value => String(value || '').toLocaleLowerCase().includes(term)) ||
      (owner.pets || []).some(pet => (pet.name || '').toLocaleLowerCase().includes(term))
    );
    if (this.cityFilter) this.filteredOwners = this.filteredOwners.filter(o => o.city === this.cityFilter);
    const value = (owner: Owner) => this.sortKey === 'name' ? `${owner.firstName} ${owner.lastName}` : String(owner[this.sortKey] || '');
    this.filteredOwners.sort((left, right) => value(left).localeCompare(value(right)) * (this.sortAscending ? 1 : -1));
    this.currentPage = 1;
  }

  cityFilter = '';
  get cities(): string[] { return Array.from(new Set(this.owners.map(o => o.city))).filter(Boolean).sort(); }
  exportRecords() { exportCsv('owners.csv',['Name','Address','City','Telephone','Pets'],this.filteredOwners.map(o => [`${o.firstName} ${o.lastName}`,o.address,o.city,o.telephone,(o.pets || []).map(p=>p.name).join(', ')])); }
  get pageCount(): number {
    return Math.max(1, Math.ceil(this.filteredOwners.length / this.pageSize));
  }

  get paginatedOwners(): Owner[] {
    const offset = (this.currentPage - 1) * this.pageSize;
    return this.filteredOwners.slice(offset, offset + this.pageSize);
  }

  changePage(page: number) {
    this.currentPage = Math.max(1, Math.min(page, this.pageCount));
  }

  onSelect(owner: Owner) {
    this.router.navigate(['/owners', owner.id]);
  }

  addOwner() {
    this.router.navigate(['/owners/add']);
  }

  searchByLastName(lastName: string) {
    this.searchTerm = (lastName || '').trim();
    this.applyFilters();
  }
}
