import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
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

  authorizationHeader(): string | null {
    const session = this.session();
    return session && session.expiresAt > Date.now() ? session.authorization : null;
  }

  login(credentials: { email: string; password: string }): Observable<void> {
    return this.http.post<LoginResponse>(environment.loginApiUrl, credentials).pipe(
      map(({ accessToken, tokenType, expiresIn }) => {
        this.session.set({
          authorization: `${tokenType} ${accessToken}`,
          expiresAt: Date.now() + expiresIn * 1000,
        });
      }),
    );
  }
}
