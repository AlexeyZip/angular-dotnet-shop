import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import {
  cartFeature,
  loadServerCart,
  removeFromCart,
  removeServerCartItem,
  saveServerCartQuantity,
  selectCartBlocked,
  selectCartSubtotal,
  selectTotalQuantity,
  setCartItemQuantity,
} from './cart.store';
import { DecimalPipe } from '@angular/common';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, DecimalPipe],
  template: `
    <h1>Корзина</h1>
    @if (cartLoadFailed()) {
      <p role="alert">Не удалось синхронизировать корзину.</p>
      <button type="button" (click)="retryCart()">Обновить корзину</button>
    }
    <p>Всего товаров: {{ totalQuantity() }}</p>

    <ul>
      @for (item of items(); track item.id) {
        <li>
          {{ item.name }} — {{ item.price }} за шт.

          <button
            type="button"
            [disabled]="cartBlocked() || item.quantity <= 1"
            (click)="setQuantity(item.id, item.quantity - 1)"
          >
            −
          </button>

          {{ item.quantity }}

          <button
            type="button"
            [disabled]="cartBlocked()"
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
  private readonly auth = inject(AuthService);

  readonly items = this.store.selectSignal(cartFeature.selectItems);
  readonly totalQuantity = this.store.selectSignal(selectTotalQuantity);
  readonly subtotal = this.store.selectSignal(selectCartSubtotal);
  readonly cartBlocked = this.store.selectSignal(selectCartBlocked);
  readonly cartLoadFailed = this.store.selectSignal(
    cartFeature.selectLoadFailed,
  );

  setQuantity(id: number, quantity: number): void {
    if (this.cartBlocked()) return;

    this.store.dispatch(
      this.auth.status() === 'signed-in'
        ? saveServerCartQuantity({ id, quantity })
        : setCartItemQuantity({ id, quantity }),
    );
  }

  remove(id: number): void {
    if (this.cartBlocked()) return;

    this.store.dispatch(
      this.auth.status() === 'signed-in'
        ? removeServerCartItem({ id })
        : removeFromCart({ id }),
    );
  }

  retryCart(): void {
    this.store.dispatch(loadServerCart());
  }
}
