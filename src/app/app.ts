import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { UsersService } from './users/users.service';

@Component({
  imports: [AsyncPipe, RouterLink, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly users = inject(UsersService);
  protected readonly signedIn = this.auth.signedIn;
  protected readonly isAdmin = this.auth.isAdmin;
  protected readonly userName = toObservable(this.auth.userId).pipe(
    switchMap((id) =>
      id
        ? this.users.getUser(id).pipe(
            map((user) => user.name),
            catchError(() => of(null)),
            startWith(null),
          )
        : of(null),
    ),
  );

  protected signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }
}
