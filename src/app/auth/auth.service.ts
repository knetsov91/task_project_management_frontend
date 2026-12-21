import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

function readUserClaims(token: string): { userId: string | null; role: string | null } {
  const payload = token.split('.')[1];
  if (!payload) return { userId: null, role: null };

  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return {
      userId: typeof claims?.sub === 'string' ? claims.sub.toLowerCase() : null,
      role: typeof claims?.role === 'string' ? claims.role : null,
    };
  } catch {
    return { userId: null, role: null };
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<{
    authorization: string;
    expiresAt: number;
    userId: string | null;
    role: string | null;
  } | null>(null);
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;

  readonly signedIn = computed(() => this.authorizationHeader() !== null);
  readonly userId = computed(() => (this.signedIn() ? this.session()?.userId ?? null : null));
  readonly isAdmin = computed(() => this.signedIn() && this.session()?.role === 'Admin');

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
          ...readUserClaims(accessToken),
        });
        this.expiryTimer = setTimeout(() => this.logout(), lifetime);
      }),
    );
  }
}
