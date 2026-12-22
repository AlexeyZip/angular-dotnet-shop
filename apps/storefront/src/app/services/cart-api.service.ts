import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { CartItem } from '../cart/cart.store';

@Injectable({ providedIn: 'root' })
export class CartApiService {
  private readonly http = inject(HttpClient);

  getCart() {
    return this.http.get<{ items: CartItem[] }>('/api/cart');
  }

  setQuantity(productId: number, quantity: number) {
    return this.http.put<void>(`/api/cart/items/${productId}`, { quantity });
  }

  removeItem(productId: number) {
    return this.http.delete<void>(`/api/cart/items/${productId}`);
  }

  mergeGuestCart(mergeId: string, items: CartItem[]) {
    return this.http.post<void>('/api/cart/merge', {
      mergeId,
      items: items.map(({ id, quantity }) => ({
        productId: id,
        quantity,
      })),
    });
  }
}
