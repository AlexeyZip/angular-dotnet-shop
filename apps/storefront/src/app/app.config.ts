import {
  ApplicationConfig,
  inject,
  Injector,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  runInInjectionContext,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AuthService } from './auth.service';
import { catalogAuthInterceptor } from './catalog-auth.interceptor';
import { provideStore, provideState, Store } from '@ngrx/store';
import { cartFeature, loadServerCart } from './cart/cart.store';
import { initCartPersistence } from './cart/cart-persistence';
import {
  loadServerCartEffect,
  writeServerCartEffect,
} from './cart/cart.effects';
import { provideEffects } from '@ngrx/effects';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes),
    provideHttpClient(withInterceptors([catalogAuthInterceptor])),
    provideEffects({ loadServerCartEffect }),
    provideEffects({ loadServerCartEffect, writeServerCartEffect }),
    provideAppInitializer(async () => {
      const auth = inject(AuthService);
      const store = inject(Store);
      const injector = inject(Injector);

      await auth.init();

      if (auth.status() === 'signed-in') {
        store.dispatch(loadServerCart());
        return;
      }

      runInInjectionContext(injector, initCartPersistence);
    }),
    provideStore(),
    provideState(cartFeature),
  ],
};
