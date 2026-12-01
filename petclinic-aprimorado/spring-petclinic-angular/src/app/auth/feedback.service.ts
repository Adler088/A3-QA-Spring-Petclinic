import {Injectable, signal} from '@angular/core';
@Injectable({providedIn:'root'})
export class FeedbackService {
  readonly message = signal('');
  readonly failure = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;
  show(message: string, failure = false) {
    if (this.timer) clearTimeout(this.timer);
    this.failure.set(failure); this.message.set(message);
    this.timer = setTimeout(() => this.message.set(''), 6500);
  }
  close() { this.message.set(''); }
}
