import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { skip } from 'rxjs';
import { cartFeature, restoreCart, type CartItem } from './cart.store';

const storageKey = 'storefront.cart.v1';

export function initCartPersistence(): void {
  const store = inject(Store);
  const destroyRef = inject(DestroyRef);

  store.dispatch(restoreCart({ items: readCart() }));

  store
    .select(cartFeature.selectItems)
    .pipe(skip(1), takeUntilDestroyed(destroyRef))
    .subscribe((items) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch {
        // Корзина продолжает работать в памяти, если браузер запретил запись.
      }
    });
}

function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return [];

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;

  const item = value as Partial<CartItem>;
  return (
    typeof item.id === 'number' &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    Number.isFinite(item.price) &&
    item.price >= 0 &&
    typeof item.quantity === 'number' &&
    Number.isSafeInteger(item.quantity) &&
    item.quantity >= 1
  );
}
