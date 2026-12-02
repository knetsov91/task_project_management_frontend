import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { catchError, map, of } from 'rxjs';
import { ProjectsService } from './projects.service';

@Component({
  imports: [AsyncPipe, DatePipe],
  selector: 'app-projects',
  templateUrl: './projects.html',
})
export class Projects {
  protected readonly projectsState = inject(ProjectsService).getProjects().pipe(
    map((projects) => ({ status: 'loaded' as const, projects })),
    catchError((error: unknown) => {
      console.error('Projects request failed', error);
      return of({ status: 'error' as const });
    }),
  );
}
