import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AuthService } from './auth.service';
import { catalogAuthInterceptor } from './catalog-auth.interceptor';
import { provideStore, provideState } from '@ngrx/store';
import { cartFeature } from './cart/cart.store';
import { initCartPersistence } from './cart/cart-persistence';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors([catalogAuthInterceptor])),
    provideAppInitializer(() => inject(AuthService).init()),
    provideAppInitializer(initCartPersistence),
    provideStore(),
    provideState(cartFeature),
  ],
};
