import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { App } from './app';
import { AuthService } from './auth/auth.service';
import { routes } from './app.routes';
import { UsersService } from './users/users.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: {
            authorizationHeader: () => 'Bearer test-token',
            signedIn: () => true,
            isAdmin: () => true,
            userId: signal<string | null>(null),
          },
        },
        { provide: UsersService, useValue: { getUsers: () => of([]) } },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toBe('Task Project Management');
  });

  it('should show the users component at /users', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/users');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('main app-users')).toBeTruthy();
  });
});
