import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { Product } from '../models/product.model';
import { environment } from '../../../environments/environment';
import { catchError, map, switchMap } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AdminProductService {
  private apiUrl = `${environment.apiUrl}/api/admin`;
  // Alternate base (some backends expose admin endpoints without /admin prefix)
  private altApiUrl = `${environment.apiUrl}/api`;
  // Helper: perform an OPTIONS request to see which methods are allowed on a URL
  private checkMethodAllowed(url: string, method: string): Observable<boolean> {
    return this.http.options(url, { observe: 'response' }).pipe(
      map(resp => {
        const allow = resp.headers.get('Allow') || resp.headers.get('allow') || '';
        if (!allow) return false;
        return allow.split(/,\s*/i).map(s => s.toUpperCase()).includes(method.toUpperCase());
      }),
      catchError(() => of(false))
    );
  }

  constructor(private http: HttpClient) {}

  list(): Observable<{ data: Product[] }> {
    return this.http.get<{ data: Product[] }>(`${this.apiUrl}/products`).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 404) return this.http.get<{ data: Product[] }>(`${this.altApiUrl}/products`);
        return throwError(() => err);
      })
    );
  }

  get(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/products/${id}`).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 404) return this.http.get<Product>(`${this.altApiUrl}/products/${id}`);
        return throwError(() => err);
      })
    );
  }

  create(data: FormData) {
    const adminUrl = `${this.apiUrl}/products`;
    const publicUrl = `${this.altApiUrl}/products`;

    // First check which endpoint accepts POST. If OPTIONS indicates POST
    // is allowed we use that endpoint. However some servers only report
    // allowed methods for unauthenticated requests; the actual POST may
    // succeed when sent with credentials. Therefore if OPTIONS denies POST
    // we still attempt the POST and fall back to the public URL on 404/405.
    return this.checkMethodAllowed(adminUrl, 'POST').pipe(
      switchMap(allowed => {
        const tryAdminPost$ = this.http.post(adminUrl, data).pipe(
          catchError(err => {
            if (err && (err.status === 404 || err.status === 405)) {
              return this.http.post(publicUrl, data).pipe(
                catchError(err2 => throwError(() => err2))
              );
            }
            return throwError(() => err);
          })
        );

        if (allowed) {
          return tryAdminPost$;
        }

        // OPTIONS said admin POST not allowed; still try admin (may work with auth),
        // fallback to public on 404/405.
        return tryAdminPost$;
      }),
      catchError(err => throwError(() => err))
    );
  }

  update(id: number, data: FormData) {
  // Some backends (for example Laravel) do not parse multipart form-data for
  // HTTP PATCH requests correctly. To ensure the uploaded fields are
  // available server-side, use POST with a method override.
  // If caller already appended _method, avoid duplicating it.
  if (data instanceof FormData && !data.has('_method')) {
    data.append('_method', 'PATCH');
  }
    const adminUrl = `${this.apiUrl}/products/${id}`;
    const publicUrl = `${this.altApiUrl}/products/${id}`;
    // Simpler sequential attempts: try POST to admin (with _method override), then PUT to admin,
    // then POST to public, then PUT to public. This avoids OPTIONS/preflight checks here and
    // surfaces server responses more clearly for debugging. Note: CORS must still be enabled on
    // the backend for successful cross-origin requests.
    const attempt = (method: string, url: string) => {
      // use generic request so we can send FormData as body
      return this.http.request(method, url, { body: data });
    };

    // Try sequence
    return attempt('POST', adminUrl).pipe(
      catchError(err1 => {
        // eslint-disable-next-line no-console
        console.debug('[AdminProductService] POST admin failed', adminUrl, err1 && err1.status);
        if (err1 && (err1.status === 405 || err1.status === 404)) {
          return attempt('PUT', adminUrl).pipe(
            catchError(err2 => {
              // eslint-disable-next-line no-console
              console.debug('[AdminProductService] PUT admin failed', adminUrl, err2 && err2.status);
              return attempt('POST', publicUrl).pipe(
                catchError(err3 => {
                  // eslint-disable-next-line no-console
                  console.debug('[AdminProductService] POST public failed', publicUrl, err3 && err3.status);
                  return attempt('PUT', publicUrl).pipe(
                    catchError(err4 => {
                      // eslint-disable-next-line no-console
                      console.error('[AdminProductService] update failed (all attempts)', { err1, err2, err3, err4 });
                      return throwError(() => err4 || err3 || err2 || err1 || { status: 405, message: 'No write method allowed on product endpoints' });
                    })
                  );
                })
              );
            })
          );
        }
        // If POST admin failed for a reason other than 405/404, try public POST as a fallback
        return attempt('POST', publicUrl).pipe(
          catchError(errPub => {
            // eslint-disable-next-line no-console
            console.error('[AdminProductService] POST public fallback failed', publicUrl, errPub && errPub.status);
            return throwError(() => err1);
          })
        );
      })
    );
  }

  delete(id: number) {
    return this.http.delete(`${this.apiUrl}/products/${id}`).pipe(
      catchError((err: HttpErrorResponse) => {
        if (err.status === 404) return this.http.delete(`${this.altApiUrl}/products/${id}`);
        return throwError(() => err);
      })
    );
  }
}
