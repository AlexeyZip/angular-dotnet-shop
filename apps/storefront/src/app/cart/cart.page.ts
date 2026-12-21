import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import {
  cartFeature,
  removeFromCart,
  selectCartSubtotal,
  selectTotalQuantity,
  setCartItemQuantity,
} from './cart.store';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, DecimalPipe],
  template: `
    <h1>Корзина</h1>
    <p>Всего товаров: {{ totalQuantity() }}</p>

    <ul>
      @for (item of items(); track item.id) {
        <li>
          {{ item.name }} — {{ item.price }} за шт.

          <button
            type="button"
            [disabled]="item.quantity <= 1"
            (click)="setQuantity(item.id, item.quantity - 1)"
          >
            −
          </button>

          {{ item.quantity }}

          <button
            type="button"
            (click)="setQuantity(item.id, item.quantity + 1)"
          >
            +
          </button>

          <button type="button" (click)="remove(item.id)">Удалить</button>
        </li>
        <p>Итого: {{ subtotal() | number: '1.2-2' }}</p>
      } @empty {
        <li>Корзина пока пуста.</li>
      }
    </ul>

    <a routerLink="/catalog">Вернуться в каталог</a>
  `,
})
export class CartPage {
  private readonly store = inject(Store);

  readonly items = this.store.selectSignal(cartFeature.selectItems);
  readonly totalQuantity = this.store.selectSignal(selectTotalQuantity);
  readonly subtotal = this.store.selectSignal(selectCartSubtotal);

  setQuantity(id: number, quantity: number): void {
    this.store.dispatch(setCartItemQuantity({ id, quantity }));
  }

  remove(id: number): void {
    this.store.dispatch(removeFromCart({ id }));
  }
}
