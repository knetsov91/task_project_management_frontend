import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProjectTask, TasksService } from './tasks.service';

const statusLabels: Partial<Record<number, string>> = {
  0: 'Todo',
  1: 'In progress',
  2: 'Completed',
};

const transitions: Partial<Record<number, readonly number[]>> = {
  0: [1],
  1: [2],
};

@Component({
  selector: 'app-task-status',
  template: `
    <p>
      <strong>Status:</strong> {{ labels[status()] ?? 'Unknown status' }}
      @if (editable()) {
        @for (next of nextStatuses(); track next) {
          <button type="button" [disabled]="saving()" (click)="changeStatus(next)">
            Move to {{ labels[next] }}
          </button>
        }
      }
    </p>
    @if (failed()) {
      <p role="alert">Couldn’t update the task status. Try again.</p>
    }
  `,
})
export class TaskStatus {
  readonly task = input.required<ProjectTask>();
  readonly editable = input(false);
  private readonly tasks = inject(TasksService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly savedStatus = signal<{ source: ProjectTask; status: number } | null>(null);

  protected readonly labels = statusLabels;
  protected readonly status = computed(() => {
    const task = this.task();
    const saved = this.savedStatus();
    return saved?.source === task ? saved.status : task.status;
  });
  protected readonly nextStatuses = computed(() => transitions[this.status()] ?? []);
  protected readonly saving = signal(false);
  protected readonly failed = signal(false);

  protected changeStatus(next: number): void {
    if (!this.editable() || this.saving() || !this.nextStatuses().includes(next)) return;

    const task = this.task();
    this.failed.set(false);
    this.saving.set(true);
    this.tasks.changeStatus(task.id, next)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: (updated) => this.savedStatus.set({ source: task, status: updated.status }),
        error: () => this.failed.set(true),
      });
  }
}
