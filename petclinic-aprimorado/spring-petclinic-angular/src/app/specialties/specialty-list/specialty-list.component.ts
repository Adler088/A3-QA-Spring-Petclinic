import {exportCsv} from '../../parts/csv-export';
/*
 *
 *  * Copyright 2016-2018 the original author or authors.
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

import {DeleteConfirmationService} from '../../parts/delete-confirmation/delete-confirmation.service';
import {ChangeDetectorRef, Component, inject, OnInit} from '@angular/core';
import {Specialty} from '../specialty';
import {SpecialtyService} from '../specialty.service';
import {Router} from '@angular/router';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-specialty-list',
  standalone: false,
  templateUrl: './specialty-list.component.html',
  styleUrls: ['./specialty-list.component.css']
})
export class SpecialtyListComponent implements OnInit {
  private readonly confirmation = inject(DeleteConfirmationService);
  deleting = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  specialties: Specialty[];
  errorMessage: string;
  responseStatus: number;
  isInsert = false;
  searchTerm = '';
  page = 1; pageSize = 10; ascending = true;
  get pages(): number { return Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize)); }
  get displayed(): Specialty[] { const page = Math.min(this.page,this.pages); return this.filteredItems.slice((page-1)*this.pageSize,page*this.pageSize); }
  movePage(step: number) { this.page = Math.max(1, Math.min(this.pages,Math.min(this.page,this.pages)+step)); }
  exportRecords() { exportCsv('specialties.csv', ['Name'], this.filteredItems.map(item => [item.name])); }

  get filteredItems(): Specialty[] {
    const term = this.searchTerm.trim().toLocaleLowerCase();
    return this.specialties.filter(item => (item.name || '').toLocaleLowerCase().includes(term)).sort((x,y) => (x.name || '').localeCompare(y.name || '') * (this.ascending ? 1 : -1));
  }
  isSpecialitiesDataReceived: boolean = false;

  constructor(private specService: SpecialtyService, private router: Router) {
    this.specialties = [];
  }

  ngOnInit() {
    this.specService.getSpecialties().pipe(
      finalize(() => {
        this.isSpecialitiesDataReceived = true;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      specialties => this.specialties = specialties,
      error => this.errorMessage = error as any);
  }

  async deleteSpecialty(specialty: Specialty): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    let confirmed = false;
    try {
      confirmed = await this.confirmation.confirm(`Delete specialty ${specialty.name}?`);
    } catch {
      this.errorMessage = 'Could not open the confirmation dialog. Please try again.';
    }
    if (!confirmed) {
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
      return;
    }
    this.errorMessage = '';
    this.specService.deleteSpecialty(specialty.id.toString()).pipe(
      finalize(() => {
        this.deleting = false;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      response => {
        this.responseStatus = response;
        this.specialties = this.specialties.filter(currentItem => !(currentItem.id === specialty.id));
      },
      error => this.errorMessage = error as any);
  }

  onNewSpecialty(newSpecialty: Specialty) {
    this.specialties.push(newSpecialty);
    this.showAddSpecialtyComponent();
  }

  showAddSpecialtyComponent() {
    this.isInsert = !this.isInsert;
  }

  showEditSpecialtyComponent(updatedSpecialty: Specialty) {
    this.router.navigate(['/specialties', updatedSpecialty.id.toString(), 'edit']);
  }

  gotoHome() {
    this.router.navigate(['/welcome']);
  }

}
