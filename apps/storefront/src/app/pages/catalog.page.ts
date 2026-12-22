import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { CatalogApiService, Product } from '../services/catalog-api.service';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  distinctUntilChanged,
  finalize,
  map,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../auth.service';
import { Store } from '@ngrx/store';
import {
  addToCart,
  cartFeature,
  saveServerCartQuantity,
  selectCartBlocked,
  selectTotalQuantity,
} from '../cart/cart.store';

@Component({
  selector: 'app-catalog-page',
  imports: [AsyncPipe, RouterLink, ReactiveFormsModule],
  template: `
    <h1>Каталог</h1>

    @if (auth.status() === 'signed-in') {
      <button type="button" (click)="auth.logout()">Выйти</button>
    } @else if (auth.status() === 'guest') {
      <button type="button" (click)="auth.login()">Войти</button>
    } @else {
      <p role="status">Вход временно недоступен.</p>
    }

    <button type="button" (click)="loadProfile()">Проверить вход</button>
    <p role="status">{{ profileMessage() }}</p>

    <form (submit)="$event.preventDefault(); applyFilters()">
      <label>
        Название товара
        <input type="search" [formControl]="searchControl" />
      </label>

      <label>
        Максимальная цена
        <input
          type="number"
          min="0"
          step="0.01"
          [formControl]="maxPriceControl"
        />
      </label>
      <button type="submit" [disabled]="maxPriceControl.invalid">
        Применить
      </button>
    </form>

    @if (deleteError(); as error) {
      <p role="alert">{{ error }}</p>
    }

    @if (productsPage$ | async; as response) {
      <p>
        Страница {{ response.page }}. Найдено товаров: {{ response.totalCount }}
      </p>

      <ul>
        @for (product of response.items; track product.id) {
          <li>
            {{ product.name }} — {{ product.price }} ({{ product.category }})
            @if (auth.canManageCatalog()) {
              <a [routerLink]="['/catalog', product.id, 'edit']"
                >Редактировать</a
              >
              <button
                type="button"
                [disabled]="deletingId() !== null"
                (click)="deleteProduct(product)"
              >
                {{ deletingId() === product.id ? 'Удаляем…' : 'Удалить' }}
              </button>
            }
            <button type="button" (click)="addProduct(product)">
              В корзину
            </button>
          </li>
        } @empty {
          <li>На этой странице нет товаров.</li>
        }
      </ul>

      <nav aria-label="Страницы каталога">
        @if (response.page > 1) {
          <a
            [routerLink]="['/catalog']"
            [queryParams]="{ page: response.page - 1 }"
            queryParamsHandling="merge"
            >Назад</a
          >
        }

        @if (response.page * response.pageSize < response.totalCount) {
          <a
            [routerLink]="['/catalog']"
            [queryParams]="{ page: response.page + 1 }"
            queryParamsHandling="merge"
            >Вперёд</a
          >
        }
      </nav>
    }
  `,
})
export class CatalogPage {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  private readonly store = inject(Store);

  readonly maxPriceControl = new FormControl<number | null>(
    null,
    Validators.min(0),
  );

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly profileMessage = signal('');
  readonly cartItems = this.store.selectSignal(cartFeature.selectItems);
  readonly cartBlocked = this.store.selectSignal(selectCartBlocked);

  private readonly refreshCatalog$ = new Subject<void>();
  readonly productsPage$ = this.route.queryParamMap.pipe(
    map((params) => {
      const page = Number(params.get('page') ?? '1');
      const rawMaxPrice = params.get('maxPrice');
      const maxPrice = rawMaxPrice?.trim() ? Number(rawMaxPrice) : null;

      return {
        page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
        maxPrice:
          maxPrice !== null && Number.isFinite(maxPrice) && maxPrice >= 0
            ? maxPrice
            : null,
        search: params.get('search')?.trim() ?? '',
      };
    }),
    distinctUntilChanged(
      (previous, current) =>
        previous.page === current.page &&
        previous.maxPrice === current.maxPrice &&
        previous.search === current.search,
    ),
    tap(({ maxPrice, search }) => {
      this.maxPriceControl.setValue(maxPrice);
      this.searchControl.setValue(search);
    }),
    switchMap(({ page, maxPrice, search }) =>
      this.refreshCatalog$.pipe(
        startWith(void 0),
        switchMap(() =>
          this.catalogApi.getProducts(page, undefined, maxPrice, search),
        ),
        tap(({ page, pageSize, totalCount }) => {
          const lastPage = Math.max(1, Math.ceil(totalCount / pageSize));

          if (page > lastPage) {
            void this.router.navigate([], {
              relativeTo: this.route,
              queryParams: { page: lastPage },
              queryParamsHandling: 'merge',
              replaceUrl: true,
            });
          }
        }),
      ),
    ),
  );

  readonly deletingId = signal<number | null>(null);
  readonly deleteError = signal('');

  applyFilters(): void {
    if (this.maxPriceControl.invalid) {
      return;
    }

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        maxPrice: this.maxPriceControl.value,
        page: 1,
        search: this.searchControl.value,
      },
      queryParamsHandling: 'merge',
    });
  }

  deleteProduct(product: Product): void {
    if (
      this.deletingId() !== null ||
      !window.confirm(`Удалить «${product.name}»?`)
    ) {
      return;
    }

    this.deleteError.set('');
    this.deletingId.set(product.id);

    this.catalogApi
      .deleteProduct(product.id)
      .pipe(finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => this.refreshCatalog$.next(),
        error: () => this.deleteError.set('Не удалось удалить товар.'),
      });
  }

  addProduct(product: Product): void {
    if (this.cartBlocked()) return;

    if (this.auth.status() === 'signed-in') {
      const current = this.cartItems().find((item) => item.id === product.id);

      this.store.dispatch(
        saveServerCartQuantity({
          id: product.id,
          quantity: (current?.quantity ?? 0) + 1,
        }),
      );
      return;
    }

    this.store.dispatch(addToCart({ product }));
  }

  async loadProfile(): Promise<void> {
    try {
      const { userId } = await this.auth.getCurrentUser();
      this.profileMessage.set(`ID пользователя: ${userId}`);
    } catch {
      this.profileMessage.set('Не удалось загрузить профиль.');
    }
  }
}
