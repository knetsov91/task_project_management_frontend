import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ProjectTask {
  id: string;
  title: string;
  description: string | null;
  status: number;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);

  getTasks(projectId: string): Observable<ProjectTask[]> {
    return this.http.get<ProjectTask[]>(this.tasksUrl(projectId));
  }

  createTask(
    projectId: string,
    task: { title: string; description: string | null },
  ): Observable<ProjectTask> {
    return this.http.post<ProjectTask>(this.tasksUrl(projectId), task);
  }

  private tasksUrl(projectId: string): string {
    return `${environment.projectsApiUrl}/${encodeURIComponent(projectId)}/tasks`;
  }
}
