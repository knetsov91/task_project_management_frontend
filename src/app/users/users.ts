import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { UsersService } from './users.service';

interface UserSummary {
  name: string;
  email?: string;
}

function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

function summarizeUsers(response: unknown): UserSummary[] {
  const users = response && typeof response === 'object' && 'users' in response
    ? response.users
    : response;

  if (!Array.isArray(users)) {
    throw new Error('Expected the Users API to return a list of users.');
  }

  return users.map((user: unknown) => {
    if (!user || typeof user !== 'object') {
      throw new Error('Expected a user object in the Users API response.');
    }

    const fields = user as Record<string, unknown>;
    const email = readText(fields['email']);
    const fullName = [readText(fields['firstName']), readText(fields['lastName'])]
      .filter(Boolean)
      .join(' ');
    const name =
      readText(fields['name']) ||
      readText(fields['fullName']) ||
      fullName ||
      readText(fields['username']) ||
      email ||
      'Unnamed user';

    return { name, email };
  });
}

@Component({
  imports: [AsyncPipe],
  selector: 'app-users',
  styleUrl: './users.css',
  templateUrl: './users.html',
})
export class Users {
  protected readonly usersState = inject(UsersService).getUsers().pipe(
    map((data) => ({ status: 'loaded' as const, users: summarizeUsers(data) })),
    catchError((error: unknown) => {
      console.error('Users request failed', error);
      return of({ status: 'error' as const });
    }),
  );
}
