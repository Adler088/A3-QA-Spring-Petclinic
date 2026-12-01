import {exportCsv} from '../../parts/csv-export';
import {DeleteConfirmationService} from '../../parts/delete-confirmation/delete-confirmation.service';
import {ChangeDetectorRef, Component, inject, OnInit} from '@angular/core';
import {PetType} from '../pettype';
import {Router} from '@angular/router';
import {PetTypeService} from '../pettype.service';
import {Specialty} from '../../specialties/specialty';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-pettype-list',
  standalone: false,
  templateUrl: './pettype-list.component.html',
  styleUrls: ['./pettype-list.component.css']
})
export class PettypeListComponent implements OnInit {
  private readonly confirmation = inject(DeleteConfirmationService);
  deleting = false;
  private readonly changeDetectorRef = inject(ChangeDetectorRef);

  pettypes: PetType[];
  errorMessage: string;
  responseStatus: number;
  isPetTypesDataReceived: boolean = false;
  isInsert = false;
  searchTerm = '';
  page = 1; pageSize = 10; ascending = true;
  get pages(): number { return Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize)); }
  get displayed(): PetType[] { const page = Math.min(this.page,this.pages); return this.filteredItems.slice((page-1)*this.pageSize,page*this.pageSize); }
  movePage(step: number) { this.page = Math.max(1, Math.min(this.pages,Math.min(this.page,this.pages)+step)); }
  exportRecords() { exportCsv('pettypes.csv', ['Name'], this.filteredItems.map(item => [item.name])); }

  get filteredItems(): PetType[] {
    const term = this.searchTerm.trim().toLocaleLowerCase();
    return this.pettypes.filter(item => (item.name || '').toLocaleLowerCase().includes(term)).sort((x,y) => (x.name || '').localeCompare(y.name || '') * (this.ascending ? 1 : -1));
  }

  constructor(private pettypeService: PetTypeService, private router: Router) {
    this.pettypes = [] as PetType[];
  }

  ngOnInit() {
    this.pettypeService.getPetTypes().pipe(
      finalize(() => {
        this.isPetTypesDataReceived = true;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      pettypes => this.pettypes = pettypes,
      error => this.errorMessage = error as any
      );
  }

  async deletePettype(pettype: PetType): Promise<void> {
    if (this.deleting) return;
    this.deleting = true;
    let confirmed = false;
    try {
      confirmed = await this.confirmation.confirm(`Delete pet type ${pettype.name}?`);
    } catch {
      this.errorMessage = 'Could not open the confirmation dialog. Please try again.';
    }
    if (!confirmed) {
      this.deleting = false;
      this.changeDetectorRef.markForCheck();
      return;
    }
    this.errorMessage = '';
    this.pettypeService.deletePetType(pettype.id.toString()).pipe(
      finalize(() => {
        this.deleting = false;
        this.changeDetectorRef.markForCheck();
      })
    ).subscribe(
      response => {
        this.responseStatus = response;
        this.pettypes = this.pettypes.filter(currentItem => !(currentItem.id === pettype.id));
      },
      error => this.errorMessage = error as any);
  }

  onNewPettype(newPetType: Specialty) {
    this.pettypes.push(newPetType);
    this.showAddPettypeComponent();
  }

  showAddPettypeComponent() {
    this.isInsert = !this.isInsert;
  }

  showEditPettypeComponent(updatedPetType: PetType) {
    this.router.navigate(['/pettypes', updatedPetType.id.toString(), 'edit']);
  }

  gotoHome() {
    this.router.navigate(['/welcome']);
  }
}
