import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
}

export interface ProjectPage {
  items: Project[];
  page: number;
  pageSize: number;
  totalCount: number;
}

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(environment.projectsApiUrl);
  }

  getProjectsPage(page: number, pageSize: number, search = ''): Observable<ProjectPage> {
    return this.requestProjectsPage(environment.projectsApiUrl, page, pageSize, search);
  }

  getOwnedProjects(userId: string): Observable<Project[]> {
    const url = `${environment.usersApiUrl}/${encodeURIComponent(userId)}/projects`;
    const authorization = this.auth.authorizationHeader();
    return this.http.get<Project[]>(url, {
      headers: authorization ? { Authorization: authorization } : {},
    });
  }

  getOwnedProjectsPage(userId: string, page: number, pageSize: number, search = ''): Observable<ProjectPage> {
    const url = `${environment.usersApiUrl}/${encodeURIComponent(userId)}/projects`;
    return this.requestProjectsPage(url, page, pageSize, search);
  }

  private requestProjectsPage(url: string, page: number, pageSize: number, search: string): Observable<ProjectPage> {
    const authorization = this.auth.authorizationHeader();
    return this.http.get<ProjectPage>(url, {
      headers: authorization ? { Authorization: authorization } : {},
      params: search ? { page, pageSize, search } : { page, pageSize },
    }).pipe(
      map((response) => {
        if (
          !Array.isArray(response?.items) ||
          !Number.isInteger(response.page) || response.page < 1 ||
          !Number.isInteger(response.pageSize) || response.pageSize < 1 ||
          !Number.isInteger(response.totalCount) || response.totalCount < 0
        ) {
          throw new Error('Expected paginated projects with items, page, pageSize and totalCount.');
        }

        return response;
      }),
    );
  }

  createProject(project: { name: string; description: string | null; ownerId: string }): Observable<Project> {
    return this.http.post<Project>(environment.projectsApiUrl, project);
  }
}
