import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
}

export interface ProductsPage {
  items: Product[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CreateProductRequest {
  name: string;
  price: number;
  category: string;
}

@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly http = inject(HttpClient);

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`/api/products/${id}`);
  }

  getProducts(page = 1, pageSize = 10): Observable<ProductsPage> {
    return this.http.get<ProductsPage>('/api/products', {
      params: { page, pageSize },
    });
  }

  createProduct(request: CreateProductRequest): Observable<Product> {
    return this.http.post<Product>('/api/products', request);
  }

  updateProduct(
    id: number,
    request: CreateProductRequest,
  ): Observable<Product> {
    return this.http.put<Product>(`/api/products/${id}`, request);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`/api/products/${id}`);
  }
}
