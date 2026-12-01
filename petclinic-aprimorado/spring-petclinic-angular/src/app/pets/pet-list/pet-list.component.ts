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
import {ChangeDetectorRef, Component, inject, Input, OnInit} from '@angular/core';
import {finalize} from 'rxjs/operators';
import {Router} from '@angular/router';
import {PetService} from '../pet.service';
import {Pet} from '../pet';

@Component({
  selector: 'app-pet-list',
  standalone: false,
  templateUrl: './pet-list.component.html',
  styleUrls: ['./pet-list.component.css']
})
export class PetListComponent implements OnInit {
  private readonly confirmation = inject(DeleteConfirmationService);
  deleting = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  errorMessage: string;
  @Input() pet: Pet;
  responseStatus: number;
  deleteSuccess = false;

  constructor(private router: Router, private petService: PetService) {
    this.pet = {} as Pet;
  }

  ngOnInit() {
  }

  editPet(pet: Pet) {
    this.router.navigate(['/pets', pet.id, 'edit']);
  }

  async deletePet(pet: Pet): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    let confirmed = false;
    try {
      confirmed = await this.confirmation.confirm(`Delete pet ${pet.name}?`);
    } catch {
      this.errorMessage = 'Could not open the confirmation dialog. Please try again.';
    }
    if (!confirmed) {
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
      return;
    }
    this.errorMessage = '';
    this.petService.deletePet(pet.id.toString()).pipe(
      finalize(() => {
        this.deleting = false;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      response => {
        this.deleteSuccess = true;
        this.pet = {} as Pet;
      },
      error => this.errorMessage = error as any);
  }

  addVisit(pet: Pet) {
    this.router.navigate(['/pets', pet.id, 'visits', 'add']);
  }

}
