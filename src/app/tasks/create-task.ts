import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { TasksService } from './tasks.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-create-task',
  templateUrl: './create-task.html',
})
export class CreateTask {
  readonly projectId = input.required<string>();
  private readonly tasks = inject(TasksService);
  private readonly destroyRef = inject(DestroyRef);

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
        },
        error: () => this.failed.set(true),
      });
  }
}
