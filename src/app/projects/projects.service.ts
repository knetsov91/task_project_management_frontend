import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';

export interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getProjects(): Observable<Project[]> {
    return this.http.get<Project[]>(environment.projectsApiUrl);
  }

  getOwnedProjects(userId: string): Observable<Project[]> {
    const url = `${environment.usersApiUrl}/${encodeURIComponent(userId)}/projects`;
    const authorization = this.auth.authorizationHeader();
    return this.http.get<Project[]>(url, {
      headers: authorization ? { Authorization: authorization } : {},
    });
  }

  createProject(project: { name: string; description: string | null; ownerId: string }): Observable<Project> {
    return this.http.post<Project>(environment.projectsApiUrl, project);
  }
}
