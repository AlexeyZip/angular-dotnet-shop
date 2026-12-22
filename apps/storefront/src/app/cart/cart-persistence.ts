import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngrx/store';
import { skip } from 'rxjs';
import { cartFeature, restoreCart, type CartItem } from './cart.store';

const storageKey = 'storefront.cart.v1';

type GuestCartSnapshot = {
  mergeId: string;
  items: CartItem[];
};

export function initCartPersistence(): void {
  const store = inject(Store);
  const destroyRef = inject(DestroyRef);

  store.dispatch(restoreCart({ items: readGuestCart()?.items ?? [] }));

  store
    .select(cartFeature.selectItems)
    .pipe(skip(1), takeUntilDestroyed(destroyRef))
    .subscribe((items) => {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ mergeId: crypto.randomUUID(), items }),
        );
      } catch {
        // Гостевая корзина продолжит работать в памяти.
      }
    });
}

export function readGuestCart(): GuestCartSnapshot | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return null;

    const parsed: unknown = JSON.parse(raw);

    // Старый формат корзины был обычным массивом.
    if (Array.isArray(parsed)) {
      const snapshot = {
        mergeId: crypto.randomUUID(),
        items: parsed.filter(isCartItem),
      };

      localStorage.setItem(storageKey, JSON.stringify(snapshot));
      return snapshot;
    }

    if (typeof parsed !== 'object' || parsed === null) return null;

    const { mergeId, items } = parsed as Partial<GuestCartSnapshot>;

    if (typeof mergeId !== 'string' || !Array.isArray(items)) {
      return null;
    }

    return { mergeId, items: items.filter(isCartItem) };
  } catch {
    return null;
  }
}

export function clearGuestCart(mergeId: string): void {
  try {
    if (readGuestCart()?.mergeId === mergeId) {
      localStorage.removeItem(storageKey);
    }
  } catch {
    // При следующей попытке сервер распознает тот же mergeId.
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
