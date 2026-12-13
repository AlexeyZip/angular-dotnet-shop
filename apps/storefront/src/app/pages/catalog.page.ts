import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { CatalogApiService } from '../services/catalog-api.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-catalog-page',
  imports: [AsyncPipe, RouterLink],
  template: `
    <h1>Каталог</h1>

    @if (productsPage$ | async; as response) {
      <p>
        Страница {{ response.page }}. Найдено товаров: {{ response.totalCount }}
      </p>

      <ul>
        @for (product of response.items; track product.id) {
          <li>
            {{ product.name }} — {{ product.price }} ({{ product.category }})
            <a [routerLink]="['/catalog', product.id, 'edit']">Редактировать</a>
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
  readonly productsPage$ = this.catalogApi.getProducts(1);
}
