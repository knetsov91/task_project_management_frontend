import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { environment } from '../../environments/environment';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-register',
  templateUrl: './register.html',
})
export class Register {
  private readonly http = inject(HttpClient);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(128)]],
  });
  protected readonly saving = signal(false);
  protected readonly registered = signal(false);
  protected readonly error = signal('');

  private readonly untilDestroyed = takeUntilDestroyed();

  protected register(): void {
    if (this.form.invalid || this.saving() || this.registered()) return;

    const { name, email, password } = this.form.getRawValue();
    this.error.set('');
    this.saving.set(true);
    this.http
      .post(environment.registerApiUrl, { name: name.trim(), email: email.trim(), password })
      .pipe(this.untilDestroyed, finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.form.reset();
          this.registered.set(true);
        },
        error: (error: unknown) =>
          this.error.set(
            error instanceof HttpErrorResponse && error.status === 409
              ? 'This email is already registered.'
              : 'Couldn’t create your account. Try again.',
          ),
      });
  }
}
