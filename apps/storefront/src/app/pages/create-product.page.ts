import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { CatalogApiService } from '../services/catalog-api.service';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-create-product-page',
  imports: [ReactiveFormsModule],
  template: `
    <h1>Новый товар</h1>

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
        {{ saving() ? 'Сохраняем…' : 'Создать товар' }}
      </button>
    </form>

    <p role="status">{{ message() }}</p>
  `,
})
export class CreateProductPage {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly router = inject(Router);

  readonly saving = signal(false);
  readonly message = signal('');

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

  save(): void {
    const { name, price, category } = this.form.getRawValue();

    if (this.form.invalid || price === null || this.saving()) {
      return;
    }

    this.message.set('');
    this.saving.set(true);

    this.catalogApi
      .createProduct({ name: name.trim(), price, category: category.trim() })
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

          this.message.set('Не удалось создать товар.');
        },
      });
  }
}
