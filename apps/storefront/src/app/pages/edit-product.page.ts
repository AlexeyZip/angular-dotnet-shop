import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CatalogApiService, Product } from '../services/catalog-api.service';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

@Component({
  selector: 'edit-product-page',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Редактировать товар</h1>

    <form [formGroup]="form" (ngSubmit)="save()">
      <label>
        Название
        <input formControlName="name" />
      </label>

      <label>
        Цена
        <input type="number" step="any" formControlName="price" />
      </label>
      @if (form.controls.price.getError('server'); as priceError) {
        <p role="alert">{{ priceError }}</p>
      }

      <label>
        Категория
        <input formControlName="category" />
      </label>

      <button type="submit" [disabled]="form.invalid || saving()">
        {{ saving() ? 'Сохраняем…' : 'Редактировать товар' }}
      </button>
    </form>

    <p role="status">{{ message() }}</p>
  `,
})
export class EditProductPage {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly saving = signal(false);
  readonly message = signal('');

  private productId = Number(this.route.snapshot.paramMap.get('id'));

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    price: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
    category: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
  });

  ngOnInit() {
    if (
      this.productId === null ||
      !Number.isInteger(this.productId) ||
      this.productId < 1
    ) {
      this.message.set('Некорректный ID товара.');
      return;
    }

    this.catalogApi.getProduct(this.productId).subscribe({
      next: (product: Product) => {
        this.form.patchValue({
          name: product.name,
          price: product.price,
          category: product.category,
        });
      },
      error: (response: HttpErrorResponse) => {
        this.message.set(
          response.status === 404
            ? 'Товар не найден.'
            : 'Не удалось загрузить товар.',
        );
      },
    });
  }

  save(): void {
    const { name, price, category } = this.form.getRawValue();

    if (this.form.invalid || price === null || this.saving()) {
      return;
    }

    this.saving.set(true);

    this.catalogApi
      .updateProduct(this.productId, {
        name: name.trim(),
        price,
        category: category.trim(),
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          void this.router.navigate(['/catalog']);
        },
        error: (response: HttpErrorResponse) => {
          const priceMessage = response.error?.errors?.Price?.[0];

          if (response.status === 400 && typeof priceMessage === 'string') {
            const priceControl = this.form.controls.price;

            priceControl.setErrors({
              ...priceControl.errors,
              server: priceMessage,
            });
            return;
          }
        },
      });
  }
}
