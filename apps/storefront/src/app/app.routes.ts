import { Route } from '@angular/router';
import { CatalogPage } from './pages/catalog.page';
import { CreateProductPage } from './pages/create-product.page';
import { EditProductPage } from './pages/edit-product.page';
import { CartPage } from './cart/cart.page';

export const appRoutes: Route[] = [
  { path: 'catalog', component: CatalogPage },
  { path: 'catalog/new', component: CreateProductPage },
  { path: 'catalog/:id/edit', component: EditProductPage },
  { path: 'cart', component: CartPage },
];
