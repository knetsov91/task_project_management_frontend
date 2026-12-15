import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, combineLatest, defer, finalize, map, of, startWith, Subject, Subscription, switchMap, timer } from 'rxjs';
import { UsersService } from '../users/users.service';
import { TasksService } from './tasks.service';

@Component({
  imports: [AsyncPipe, DatePipe, ReactiveFormsModule, RouterLink],
  selector: 'app-create-task',
  styleUrl: './create-task.css',
  templateUrl: './create-task.html',
})
export class CreateTask {
  protected readonly taskStatusLabels: Readonly<Partial<Record<number, string>>> = {
    0: 'Todo',
    1: 'In progress',
    2: 'Completed',
  };

  readonly projectId = input.required<string>();
  private readonly tasks = inject(TasksService);
  private readonly users = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refreshTasks = new Subject<void>();
  private confirmationTimer?: Subscription;

  protected readonly taskList = combineLatest([
    toObservable(this.projectId),
    this.refreshTasks.pipe(startWith(undefined)),
  ]).pipe(
    switchMap(([projectId]) =>
      this.tasks.getTasks(projectId).pipe(
        map((tasks) => ({
          status: 'loaded' as const,
          tasks,
          hasAssignees: tasks.some((task) => Boolean(task.assignedToId)),
        })),
        catchError(() => of({ status: 'error' as const })),
        startWith({ status: 'loading' as const }),
      ),
    ),
  );

  protected readonly open = signal(false);
  protected readonly assignees = defer(() => this.users.getUsers()).pipe(
    map((response) => {
      const users =
        response && typeof response === 'object' && 'users' in response ? response.users : response;
      if (!Array.isArray(users)) throw new Error('Expected a list of users.');

      const options = users
        .filter(
          (user): user is { id: string; name: string; email?: unknown } =>
            typeof user?.id === 'string' && typeof user.name === 'string',
        )
        .map(({ id, name, email }) => ({
          id,
          name,
          label: typeof email === 'string' && email.trim() ? `${name} (${email.trim()})` : name,
        }));
      return {
        status: 'loaded' as const,
        options,
        namesById: new Map(options.map(({ id, name }) => [id, name])),
      };
    }),
    catchError(() => of({ status: 'error' as const })),
  );
  protected readonly saving = signal(false);
  protected readonly createdTitle = signal('');
  protected readonly failed = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
    description: ['', Validators.maxLength(4000)],
    assignedToId: [''],
  });

  protected create(): void {
    if (this.form.invalid || this.saving()) return;

    const { title, description, assignedToId } = this.form.getRawValue();
    this.failed.set(false);
    this.confirmationTimer?.unsubscribe();
    this.createdTitle.set('');
    this.saving.set(true);
    this.tasks
      .createTask(this.projectId(), {
        title: title.trim(),
        description: description.trim() || null,
        assignedToId: assignedToId || undefined,
      })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: (task) => {
          this.form.reset();
          this.open.set(false);
          this.createdTitle.set(task.title);
          this.confirmationTimer = timer(3000)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.createdTitle.set(''));
          this.refreshTasks.next();
        },
        error: () => this.failed.set(true),
      });
  }
}
