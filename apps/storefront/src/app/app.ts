import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { selectTotalQuantity } from './cart/cart.store';

@Component({
  imports: [RouterModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly store = inject(Store);
  readonly cartQuantity = this.store.selectSignal(selectTotalQuantity);
  protected title = 'storefront';
}
