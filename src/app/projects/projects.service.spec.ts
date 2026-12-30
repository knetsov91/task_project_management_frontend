import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ProjectsService } from './projects.service';

describe('ProjectsService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { authorizationHeader: () => 'Bearer test-token' } },
      ],
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('searches all projects with pagination and an authorization header', async () => {
    const service = TestBed.inject(ProjectsService);
    const result = firstValueFrom(service.getProjectsPage(2, 5, 'portal'));
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'GET',
      url: `${environment.projectsApiUrl}?page=2&pageSize=5&search=portal`,
    });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');

    const response = { items: [], page: 2, pageSize: 5, totalCount: 5 };
    request.flush(response);
    await expect(result).resolves.toEqual(response);
  });

  it('requests all projects without pagination parameters', async () => {
    const result = firstValueFrom(TestBed.inject(ProjectsService).getProjects());
    TestBed.inject(HttpTestingController).expectOne(environment.projectsApiUrl).flush([]);
    await expect(result).resolves.toEqual([]);
  });

  it('requests a page of owned projects and returns the paginated response', async () => {
    const response = {
      items: [{
        id: 'project-id',
        name: 'Test project',
        description: null,
        ownerId: 'user-id',
        createdAt: '2026-01-01T00:00:00Z',
      }],
      page: 2,
      pageSize: 5,
      totalCount: 6,
    };

    const result = firstValueFrom(TestBed.inject(ProjectsService).getOwnedProjectsPage('user-id', 2, 5));

    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'GET',
      url: `${environment.usersApiUrl}/user-id/projects?page=2&pageSize=5`,
    });
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');

    request.flush(response);
    await expect(result).resolves.toEqual(response);
  });
});
