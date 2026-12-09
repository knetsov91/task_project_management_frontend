import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);

  createTask(
    projectId: string,
    task: { title: string; description: string | null },
  ): Observable<{ id: string; title: string }> {
    return this.http.post<{ id: string; title: string }>(
      `${environment.projectsApiUrl}/${encodeURIComponent(projectId)}/tasks`,
      task,
    );
  }
}
