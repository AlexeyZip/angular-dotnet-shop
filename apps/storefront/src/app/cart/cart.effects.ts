import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, defer, exhaustMap, map, of, switchMap, tap } from 'rxjs';
import {
  loadServerCart,
  removeServerCartItem,
  saveServerCartQuantity,
  serverCartLoaded,
  serverCartLoadFailed,
} from './cart.store';
import { CartApiService } from '../services/cart-api.service';
import { readGuestCart, clearGuestCart } from './cart-persistence';

export const loadServerCartEffect = createEffect(
  (actions$ = inject(Actions), cartApi = inject(CartApiService)) =>
    actions$.pipe(
      ofType(loadServerCart),
      exhaustMap(() =>
        defer(() => {
          const guestCart = readGuestCart();

          if (!guestCart || guestCart.items.length === 0) {
            return cartApi.getCart();
          }

          return cartApi
            .mergeGuestCart(guestCart.mergeId, guestCart.items)
            .pipe(
              tap(() => clearGuestCart(guestCart.mergeId)),
              switchMap(() => cartApi.getCart()),
            );
        }).pipe(
          map(({ items }) => serverCartLoaded({ items })),
          catchError(() => of(serverCartLoadFailed())),
        ),
      ),
    ),
  { functional: true },
);

export const writeServerCartEffect = createEffect(
  (actions$ = inject(Actions), cartApi = inject(CartApiService)) =>
    actions$.pipe(
      ofType(saveServerCartQuantity, removeServerCartItem),
      exhaustMap((action) => {
        const request$ =
          action.type === saveServerCartQuantity.type
            ? cartApi.setQuantity(action.id, action.quantity)
            : cartApi.removeItem(action.id);

        return request$.pipe(
          switchMap(() => cartApi.getCart()),
          map(({ items }) => serverCartLoaded({ items })),
          catchError(() => of(serverCartLoadFailed())),
        );
      }),
    ),
  { functional: true },
);
