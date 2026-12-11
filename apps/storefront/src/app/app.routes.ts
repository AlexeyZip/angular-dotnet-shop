import { Route } from '@angular/router';
import { CatalogPage } from './pages/catalog.page';
import { CreateProductPage } from './pages/create-product.page';

export const appRoutes: Route[] = [
  { path: 'catalog', component: CatalogPage },
  { path: 'catalog/new', component: CreateProductPage },
];
