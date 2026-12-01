import {inject} from '@angular/core';
import {CanDeactivateFn} from '@angular/router';
import {AuthService} from '../auth/auth.service';
import {DeleteConfirmationService} from './delete-confirmation/delete-confirmation.service';

export const unsavedGuard: CanDeactivateFn<{hasUnsavedChanges(): boolean}> = component => {
  if (!inject(AuthService).account() || !component.hasUnsavedChanges()) return true;
  return inject(DeleteConfirmationService).confirm('Leave this form without saving?', true);
};
