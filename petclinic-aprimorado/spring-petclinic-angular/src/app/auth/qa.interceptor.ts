import {Injectable, inject, Injector} from '@angular/core';
import {HttpClient, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse, HttpErrorResponse} from '@angular/common/http';
import {Router} from '@angular/router';
import {Observable, catchError, switchMap, tap, throwError} from 'rxjs';
import {FeedbackService} from './feedback.service';
import {AuthService} from './auth.service';

@Injectable()
export class QaInterceptor implements HttpInterceptor {
  private feedback = inject(FeedbackService);
  private router = inject(Router);
  private injector = inject(Injector);
  intercept(req: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const api = req.url.startsWith('/petclinic/api/');
    const authRequest = req.url.includes('/auth/');
    const mutation = api && !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(req.method);
    const response = mutation
      ? this.injector.get(HttpClient).get<{token: string}>('/petclinic/api/auth/csrf', {withCredentials: true}).pipe(
          switchMap(({token}) => next.handle(req.clone({withCredentials: true, setHeaders: {'X-XSRF-TOKEN': token}}))))
      : next.handle(req);
    return response.pipe(tap(event => {
      if (api && !authRequest && event instanceof HttpResponse && ['POST','PUT','PATCH','DELETE'].includes(req.method)) this.feedback.show(req.method === 'DELETE' ? 'Record deleted successfully.' : 'Record saved successfully.');
    }), catchError((error: HttpErrorResponse) => {
      if (api && !authRequest) {
        if (error.status === 401) { this.injector.get(AuthService).account.set(null); this.router.navigate(['/login']); }
        else if (error.status !== 404 || req.method !== 'GET') this.feedback.show(error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504 ? 'Server unavailable. Check the backend connection and try again.' : error.status === 403 ? 'You do not have permission for this action.' : error.status === 409 ? 'Duplicate record or conflicting data.' : error.status === 400 ? 'Check the entered information.' : 'Request failed. Please try again.', true);
      }
      return throwError(() => error);
    }));
  }
}
