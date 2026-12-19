import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { firstValueFrom } from 'rxjs';

type AuthStatus = 'guest' | 'signed-in' | 'unavailable';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly keycloak = new Keycloak({
    url: 'http://localhost:8081',
    realm: 'shop',
    clientId: 'storefront',
  });

  private readonly catalogUrl = `${window.location.origin}/catalog`;
  private readonly statusState = signal<AuthStatus>('guest');

  readonly status = this.statusState.asReadonly();
  readonly canManageCatalog = computed(
    () =>
      this.status() === 'signed-in' && this.keycloak.hasRealmRole('shop-admin'),
  );

  async init(): Promise<void> {
    try {
      const authenticated = await this.keycloak.init({
        pkceMethod: 'S256',
        checkLoginIframe: false,
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
        silentCheckSsoFallback: false,
      });

      this.statusState.set(authenticated ? 'signed-in' : 'guest');
    } catch (error) {
      console.error('Не удалось инициализировать Keycloak', error);
      this.statusState.set('unavailable');
    }
  }

  async getCurrentUser(): Promise<{ userId: string }> {
    await this.keycloak.updateToken(30);

    const token = this.keycloak.token;
    if (!token) {
      throw new Error('Сначала войди в магазин.');
    }

    return firstValueFrom(
      this.http.get<{ userId: string }>('/api/me', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    );
  }

  async getAccessToken(): Promise<string> {
    await this.keycloak.updateToken(30);

    const token = this.keycloak.token;
    if (!token) {
      throw new Error('Сначала войди в магазин.');
    }

    return token;
  }

  login(): Promise<void> {
    return this.keycloak.login({
      redirectUri: this.catalogUrl,
      prompt: 'login',
    });
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: this.catalogUrl });
  }
}
