import { AsyncPipe } from '@angular/common';
import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, combineLatest, finalize, map, of, startWith, Subject, switchMap } from 'rxjs';
import { TasksService } from './tasks.service';

@Component({
  imports: [AsyncPipe, ReactiveFormsModule],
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly refreshTasks = new Subject<void>();

  protected readonly taskList = combineLatest([
    toObservable(this.projectId),
    this.refreshTasks.pipe(startWith(undefined)),
  ]).pipe(
    switchMap(([projectId]) =>
      this.tasks.getTasks(projectId).pipe(
        map((tasks) => ({ status: 'loaded' as const, tasks })),
        catchError(() => of({ status: 'error' as const })),
        startWith({ status: 'loading' as const }),
      ),
    ),
  );

  protected readonly open = signal(false);
  protected readonly saving = signal(false);
  protected readonly createdTitle = signal('');
  protected readonly failed = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200), Validators.pattern(/\S/)]],
    description: ['', Validators.maxLength(4000)],
  });

  protected create(): void {
    if (this.form.invalid || this.saving()) return;

    const { title, description } = this.form.getRawValue();
    this.failed.set(false);
    this.createdTitle.set('');
    this.saving.set(true);
    this.tasks
      .createTask(this.projectId(), { title: title.trim(), description: description.trim() || null })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: (task) => {
          this.form.reset();
          this.open.set(false);
          this.createdTitle.set(task.title);
          this.refreshTasks.next();
        },
        error: () => this.failed.set(true),
      });
  }
}
