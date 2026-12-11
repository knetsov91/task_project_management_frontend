import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getUser(userId: string): Observable<{ name: string }> {
    const url = environment.usersApiUrl.trim();
    const authorization = this.auth.authorizationHeader();
    if (!url || !authorization) {
      return throwError(() => new Error('A Users API URL and an active session are required.'));
    }

    return this.http.get<{ name: string }>(`${url}/${encodeURIComponent(userId)}`, {
      headers: { Authorization: authorization },
    });
  }

  getUsers(): Observable<unknown> {
    const url = environment.usersApiUrl.trim();

    if (!url) {
      return throwError(() => new Error('Configure environment.usersApiUrl before requesting users.'));
    }

    const authorization = this.auth.authorizationHeader();
    return this.http.get<unknown>(url, {
      headers: authorization ? { Authorization: authorization } : {},
    });
  }
}
