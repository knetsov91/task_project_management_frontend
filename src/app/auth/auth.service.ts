import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<{ authorization: string; expiresAt: number } | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly signedIn = computed(() => this.authorizationHeader() !== null);

  authorizationHeader(): string | null {
    const session = this.session();
    return session && session.expiresAt > Date.now() ? session.authorization : null;
  }

  logout(): void {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = undefined;
    this.session.set(null);
  }

  login(credentials: { email: string; password: string }): Observable<void> {
    return this.http.post<LoginResponse>(environment.loginApiUrl, credentials).pipe(
      map(({ accessToken, tokenType, expiresIn }) => {
        const lifetime = expiresIn * 1000;
        if (!accessToken || !tokenType || !Number.isFinite(lifetime) || lifetime <= 0) {
          throw new Error('Invalid login response.');
        }

        clearTimeout(this.expiryTimer);
        this.session.set({
          authorization: `${tokenType} ${accessToken}`,
          expiresAt: Date.now() + lifetime,
        });
        this.expiryTimer = setTimeout(() => this.logout(), lifetime);
      }),
    );
  }
}
