import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, Observable, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';

export interface ProjectTask {
  id: string;
  title: string;
  description: string | null;
  status: number;
  assignedToId: string | null;
  createdAt: string;
}

export type TaskStatusFilter = 0 | 1 | 2;

export interface ProjectTaskPage {
  items: ProjectTask[];
  page: number;
  pageSize: number;
  totalCount: number;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getTasks(projectId: string): Observable<ProjectTask[]> {
    return this.withAuthorization((authorization) =>
      this.http.get<ProjectTask[]>(this.tasksUrl(projectId), {
        headers: { Authorization: authorization },
      }),
    );
  }

  getTasksPage(
    projectId: string,
    page: number,
    pageSize: number,
    status?: TaskStatusFilter,
    search = '',
  ): Observable<ProjectTaskPage> {
    return this.withAuthorization((authorization) =>
      this.http.get<ProjectTaskPage>(this.tasksUrl(projectId), {
        headers: { Authorization: authorization },
        params: {
          page,
          pageSize,
          ...(status === undefined ? {} : { status }),
          ...(search ? { search } : {}),
        },
      }),
    );
  }

  changeStatus(taskId: string, status: number): Observable<ProjectTask> {
    const url = new URL(`tasks/${encodeURIComponent(taskId)}/status`, environment.projectsApiUrl);
    return this.withAuthorization((authorization) =>
      this.http.patch<ProjectTask>(url.href, { status }, {
        headers: { Authorization: authorization },
      }),
    );
  }

  createTask(
    projectId: string,
    task: { title: string; description: string | null; assignedToId?: string },
  ): Observable<ProjectTask> {
    return this.withAuthorization((authorization) =>
      this.http.post<ProjectTask>(this.tasksUrl(projectId), task, {
        headers: { Authorization: authorization },
      }),
    );
  }

  private tasksUrl(projectId: string): string {
    return `${environment.projectsApiUrl}/${encodeURIComponent(projectId)}/tasks`;
  }

  private withAuthorization<T>(request: (authorization: string) => Observable<T>): Observable<T> {
    return defer(() => {
      const authorization = this.auth.authorizationHeader();
      return authorization
        ? request(authorization)
        : throwError(() => new Error('Sign in before requesting tasks.'));
    });
  }
}
