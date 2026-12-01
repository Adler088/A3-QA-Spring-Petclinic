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
import {Visit} from '../visit';
import {VisitService} from '../visit.service';
import {finalize} from 'rxjs/operators';
import {Router} from '@angular/router';

@Component({
  selector: 'app-visit-list',
  standalone: false,
  templateUrl: './visit-list.component.html',
  styleUrls: ['./visit-list.component.css']
})
export class VisitListComponent implements OnInit {
  private readonly confirmation = inject(DeleteConfirmationService);
  deleting = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  @Input() visits: Visit[];
  responseStatus: number;
  noVisits = false;
  errorMessage: string;

  constructor(private router: Router, private visitService: VisitService) {
    this.visits = [];
  }

  ngOnInit() {
  }

  editVisit(visit: Visit) {
    this.router.navigate(['/visits', visit.id, 'edit']);
  }

  async deleteVisit(visit: Visit): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    let confirmed = false;
    try {
      confirmed = await this.confirmation.confirm(`Delete visit on ${visit.date}?`);
    } catch {
      this.errorMessage = 'Could not open the confirmation dialog. Please try again.';
    }
    if (!confirmed) {
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
      return;
    }
    this.errorMessage = '';
    this.visitService.deleteVisit(visit.id.toString()).pipe(
      finalize(() => {
        this.deleting = false;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      response => {
        this.responseStatus = response;
        const index = this.visits.indexOf(visit);
        if (index >= 0) this.visits.splice(index, 1);
        if (this.visits.length === 0) {
            this.noVisits = true;
          }
      },
      error => this.errorMessage = error as any);
  }

}
