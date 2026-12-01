import {Injectable, inject} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {firstValueFrom} from 'rxjs';
import {DeleteConfirmationComponent} from './delete-confirmation.component';

@Injectable({providedIn: 'root'})
export class DeleteConfirmationService {
  private readonly dialog = inject(MatDialog);

  async confirm(message: string, discard = false): Promise<boolean> {
    const ref = this.dialog.open<DeleteConfirmationComponent, {message: string; discard: boolean}, boolean>(DeleteConfirmationComponent, {
      data: {message, discard},
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'pc-confirm-panel',
      autoFocus: '.pc-confirm-cancel',
      restoreFocus: true,
      role: 'alertdialog',
      ariaLabel: discard ? 'Discard unsaved changes' : 'Confirm deletion'
    });
    return (await firstValueFrom(ref.afterClosed(), {defaultValue: false})) === true;
  }
}
