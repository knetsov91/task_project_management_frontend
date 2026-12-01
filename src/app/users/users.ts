import { AsyncPipe, JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { UsersService } from './users.service';

@Component({
  imports: [AsyncPipe, JsonPipe],
  selector: 'app-users',
  styleUrl: './users.css',
  templateUrl: './users.html',
})
export class Users {
  protected readonly usersState = inject(UsersService).getUsers().pipe(
    map((data) => ({ status: 'loaded' as const, data })),
    catchError((error: unknown) => {
      console.error('Users request failed', error);
      return of({ status: 'error' as const });
    }),
  );
}
