import {finalize} from 'rxjs';
import {Component, EventEmitter, OnInit, Output} from '@angular/core';
import {PetType} from '../pettype';
import {PetTypeService} from '../pettype.service';

@Component({
  selector: 'app-pettype-add',
  standalone: false,
  templateUrl: './pettype-add.component.html',
  styleUrls: ['./pettype-add.component.css']
})
export class PettypeAddComponent implements OnInit {
  saving = false;
  pettype: PetType;
  errorMessage: string;
  @Output() newPetType = new EventEmitter<PetType>();

  constructor(private pettypeService: PetTypeService) {
    this.pettype = {} as PetType;
  }

  ngOnInit() {
  }

  onSubmit(pettype: PetType) {
    if (this.saving) return;
    this.saving = true;
    pettype.id = null;
    this.pettypeService.addPetType(pettype).pipe(finalize(() => this.saving = false)).subscribe(
      newPettype => {
        this.pettype = newPettype;
        this.newPetType.emit(this.pettype);
      },
      error => this.errorMessage = error as any
    );
  }

}
