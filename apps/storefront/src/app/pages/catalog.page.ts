import { AsyncPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { CatalogApiService, Product } from '../services/catalog-api.service';
import { RouterLink } from '@angular/router';
import { finalize, startWith, Subject, switchMap } from 'rxjs';

@Component({
  selector: 'app-catalog-page',
  imports: [AsyncPipe, RouterLink],
  template: `
    <h1>Каталог</h1>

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
            <a [routerLink]="['/catalog', product.id, 'edit']">Редактировать</a>
            <button
              type="button"
              [disabled]="deletingId() !== null"
              (click)="deleteProduct(product)"
            >
              {{ deletingId() === product.id ? 'Удаляем…' : 'Удалить' }}
            </button>
          </li>
        } @empty {
          <li>На этой странице нет товаров.</li>
        }
      </ul>
    }
  `,
})
export class CatalogPage {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly refreshCatalog$ = new Subject<void>();

  readonly deletingId = signal<number | null>(null);
  readonly deleteError = signal('');
  readonly productsPage$ = this.refreshCatalog$.pipe(
    startWith(void 0),
    switchMap(() => this.catalogApi.getProducts(1)),
  );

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
}
