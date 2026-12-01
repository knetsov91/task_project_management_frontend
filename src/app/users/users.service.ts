import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  getUsers(): Observable<unknown> {
    const url = environment.usersApiUrl.trim();

    if (!url) {
      return throwError(() => new Error('Configure environment.usersApiUrl before requesting users.'));
    }

    return this.http.get<unknown>(url);
  }
}
