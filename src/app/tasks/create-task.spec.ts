import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { UsersService } from '../users/users.service';
import { CreateTask } from './create-task';

describe('CreateTask', () => {
  it('sends search and status together and uses the server count for pagination', async () => {
    TestBed.configureTestingModule({
      imports: [CreateTask],
      providers: [
        { provide: UsersService, useValue: { getUsers: () => of([]) } },
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { authorizationHeader: () => 'Bearer test-token' } },
      ],
    });
    const fixture = TestBed.createComponent(CreateTask);
    fixture.componentRef.setInput('projectId', 'project-id');
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    const url = `${environment.projectsApiUrl}/project-id/tasks`;
    http.expectOne(`${url}?page=1&pageSize=5`).flush({ items: [], page: 1, pageSize: 5, totalCount: 0 });
    await fixture.whenStable();

    const status = host.querySelector<HTMLSelectElement>('select')!;
    status.value = '0';
    status.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    http.expectOne(`${url}?page=1&pageSize=5&status=0`).flush({ items: [], page: 1, pageSize: 5, totalCount: 0 });

    const search = host.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'Review';
    search.dispatchEvent(new Event('input'));
    const request = await vi.waitFor(() => http.expectOne((req) => req.url === url));
    expect(request.request.params.get('status')).toBe('0');
    expect(request.request.params.get('search')).toBe('Review');
    expect(request.request.params.get('page')).toBe('1');
    request.flush({
      items: [{ id: '1', title: 'Write notes', description: 'Review findings', status: 0 }],
      page: 1,
      pageSize: 5,
      totalCount: 6,
    });
    await fixture.whenStable();

    expect(host.querySelector('.task-list')?.textContent).toContain('Write notes');
    expect(host.querySelector('nav')?.textContent).toContain('Page 1 of 2');
    http.verify();
  });
});
