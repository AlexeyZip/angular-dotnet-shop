import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from './auth.service';

export const catalogAuthInterceptor: HttpInterceptorFn = (request, next) => {
  const isProductWrite =
    ['POST', 'PUT', 'DELETE'].includes(request.method) &&
    /^\/api\/products(?:\/\d+)?$/.test(request.url);

  if (!isProductWrite) {
    return next(request);
  }

  const auth = inject(AuthService);

  if (auth.status() !== 'signed-in') {
    return next(request);
  }

  return from(auth.getAccessToken()).pipe(
    switchMap((token) =>
      next(
        request.clone({
          setHeaders: { Authorization: `Bearer ${token}` },
        }),
      ),
    ),
  );
};
