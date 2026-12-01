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

import {DeleteConfirmationService} from '../../parts/delete-confirmation/delete-confirmation.service';
import {ChangeDetectorRef, Component, inject, OnInit} from '@angular/core';
import {Vet} from '../vet';
import {VetService} from '../vet.service';
import {Router} from '@angular/router';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-vet-list',
  standalone: false,
  templateUrl: './vet-list.component.html',
  styleUrls: ['./vet-list.component.css']
})
export class VetListComponent implements OnInit {
  private readonly confirmation = inject(DeleteConfirmationService);
  deleting = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  vets: Vet[];
  errorMessage: string;
  responseStatus: number;
  searchTerm = '';
  page = 1; pageSize = 10; ascending = true;
  get pages(): number { return Math.max(1, Math.ceil(this.filteredVets.length / this.pageSize)); }
  get displayed(): Vet[] { const page = Math.min(this.page,this.pages); return this.filteredVets.slice((page-1)*this.pageSize,page*this.pageSize); }
  movePage(step: number) { this.page = Math.max(1, Math.min(this.pages,Math.min(this.page,this.pages)+step)); }
  exportRecords() { exportCsv('vets.csv', ['Name','Specialties'], this.filteredVets.map(item => [`${item.firstName} ${item.lastName}`,(item.specialties || []).map(s=>s.name).join(', ')])); }


  get filteredVets(): Vet[] {
    const term = this.searchTerm.trim().toLocaleLowerCase();
    return this.vets.filter(vet => [`${vet.firstName} ${vet.lastName}`, vet.firstName, vet.lastName, ...(vet.specialties || []).map(s => s.name)]
      .some(value => (value || '').toLocaleLowerCase().includes(term))).sort((x,y) => `${x.firstName} ${x.lastName}`.localeCompare(`${y.firstName} ${y.lastName}`) * (this.ascending ? 1 : -1));
  }
  isVetDataReceived: boolean = false;

  constructor(private vetService: VetService, private router: Router) {
    this.vets = [];
  }

  ngOnInit() {
    this.vetService.getVets().pipe(
      finalize(() => {
        this.isVetDataReceived = true;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      vets => this.vets = vets,
      error => this.errorMessage = error as any);
  }

  async deleteVet(vet: Vet): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    let confirmed = false;
    try {
      confirmed = await this.confirmation.confirm(`Delete veterinarian ${vet.firstName} ${vet.lastName}?`);
    } catch {
      this.errorMessage = 'Could not open the confirmation dialog. Please try again.';
    }
    if (!confirmed) {
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
      return;
    }
    this.errorMessage = '';
    this.vetService.deleteVet(vet.id.toString()).pipe(
      finalize(() => {
        this.deleting = false;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      response => {
        this.responseStatus = response;
        this.vets = this.vets.filter(currentItem => !(currentItem.id === vet.id));
      },
      error => this.errorMessage = error as any);
  }

  gotoHome() {
    this.router.navigate(['/welcome']);
  }

  addVet() {
    this.router.navigate(['/vets/add']);
  }

  editVet(vet: Vet) {
    this.router.navigate(['/vets', vet.id, 'edit']);
  }
}
