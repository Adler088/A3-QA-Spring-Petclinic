import {TestBed} from '@angular/core/testing';
import {MatDialog} from '@angular/material/dialog';
import {of} from 'rxjs';
import {DeleteConfirmationService} from './delete-confirmation.service';

describe('DeleteConfirmationService', () => {
  const open = vi.fn();
  let service: DeleteConfirmationService;
  beforeEach(() => {
    open.mockReset();
    TestBed.configureTestingModule({providers: [
      {provide: MatDialog, useValue: {open}}
    ]});
    service = TestBed.inject(DeleteConfirmationService);
  });

  it('returns true only for explicit confirmation', async () => {
    open.mockReturnValue({afterClosed: () => of(true)});
    expect(await service.confirm('Delete veterinarian?')).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('cancels when Cancel or Escape is used', async () => {
    open.mockReturnValue({afterClosed: () => of(false)});
    expect(await service.confirm('Delete pet?')).toBe(false);
    open.mockReturnValue({afterClosed: () => of(undefined)});
    expect(await service.confirm('Delete pet?')).toBe(false);
  });
});
