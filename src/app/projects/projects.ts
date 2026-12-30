import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, combineLatest, finalize, map, of, startWith, Subject, switchMap, timer } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { createSearchInput } from '../search-input';
import { UsersService } from '../users/users.service';
import { CreateTask } from '../tasks/create-task';
import { ProjectsService } from './projects.service';

@Component({
  imports: [AsyncPipe, CreateTask, DatePipe, ReactiveFormsModule],
  selector: 'app-projects',
  styleUrl: './projects.css',
  templateUrl: './projects.html',
})
export class Projects {
  private readonly projects = inject(ProjectsService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly pageSizes = [2, 5, 10, 20];
  protected readonly projectQuery = signal({ page: 1, pageSize: 5, search: '' });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150), Validators.pattern(/\S/)]],
    description: ['', Validators.maxLength(2000)],
    ownerId: ['', Validators.required],
  });
  protected readonly saving = signal(false);
  protected readonly signedIn = this.auth.signedIn;
  protected readonly showCreateForm = signal(false);
  protected readonly feedback = signal<{ text: string; error: boolean } | null>(null);

  protected readonly owners = inject(UsersService).getUsers().pipe(
    map((response) => {
      const users =
        response && typeof response === 'object' && 'users' in response ? response.users : response;
      if (!Array.isArray(users)) throw new Error('Expected a list of users.');

      const options = users.filter(
        (user): user is { id: string; name: string; email: string } =>
          typeof user?.id === 'string' &&
          typeof user.name === 'string' &&
          typeof user.email === 'string',
      );
      return { status: 'loaded' as const, users: options };
    }),
    catchError((error: unknown) => {
      console.error('Project owners request failed', error);
      return of({ status: 'error' as const });
    }),
  );

  protected readonly projectsState = combineLatest([
    toObservable(this.auth.userId),
    toObservable(this.projectQuery),
    this.refresh.pipe(startWith(undefined)),
  ]).pipe(
    switchMap(([userId, { page, pageSize, search }]) => {
      if (!userId) return of({ status: 'signed-out' as const });

      return this.projects.getOwnedProjectsPage(userId, page, pageSize, search).pipe(
        map((result) => ({
          status: 'loaded' as const,
          projects: result.items,
          page: result.page,
          totalPages: Math.max(1, Math.ceil(result.totalCount / result.pageSize)),
        })),
        catchError((error: unknown) => {
          console.error('Projects request failed', error);
          return of({ status: 'error' as const });
        }),
        startWith({ status: 'loading' as const }),
      );
    }),
  );

  protected readonly searchProjects = createSearchInput((search) => {
    this.projectQuery.update((query) => ({ ...query, search, page: 1 }));
  });

  protected changeProjectPageSize(value: string): void {
    const pageSize = Number(value);
    if (!this.pageSizes.includes(pageSize)) return;

    this.projectQuery.update((query) => ({ ...query, page: 1, pageSize }));
  }

  protected goToProjectPage(page: number): void {
    this.projectQuery.update((query) => ({ ...query, page }));
  }

  protected createProject(): void {
    if (!this.auth.authorizationHeader() || this.form.invalid || this.saving()) return;

    const { name, description, ownerId } = this.form.getRawValue();
    this.feedback.set(null);
    this.saving.set(true);
    this.projects
      .createProject({ name: name.trim(), description: description.trim() || null, ownerId })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.form.reset();
          const confirmation = { text: 'Project created.', error: false };
          this.feedback.set(confirmation);
          timer(3000)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
              if (this.feedback() === confirmation) this.feedback.set(null);
            });
          this.refresh.next();
        },
        error: (error: unknown) => {
          console.error('Create project request failed', error);
          this.feedback.set({ text: 'Couldn’t create the project. Try again.', error: true });
        },
      });
  }
}
