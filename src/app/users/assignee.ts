import { AsyncPipe, DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, forkJoin, map, of, startWith, switchMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ProjectsService } from '../projects/projects.service';
import { TasksService } from '../tasks/tasks.service';
import { TaskStatus } from '../tasks/task-status';
import { UsersService } from './users.service';

@Component({
  imports: [AsyncPipe, DatePipe, RouterLink, TaskStatus],
  styleUrl: './assignee.css',
  templateUrl: './user-details.html',
})
export class Assignee {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly projects = inject(ProjectsService);
  private readonly tasks = inject(TasksService);
  private readonly users = inject(UsersService);
  protected readonly currentUserId = this.auth.userId;

  protected readonly state = combineLatest([
    this.route.paramMap,
    toObservable(this.auth.signedIn),
  ]).pipe(
    switchMap(([params, signedIn]) => {
      if (!signedIn) return of({ status: 'signed-out' as const });
      const userId = params.get('userId')?.toLowerCase();
      if (!userId) return of({ status: 'error' as const });

      const name = this.users.getUsers().pipe(
        map((response) => {
          const users =
            response && typeof response === 'object' && 'users' in response
              ? response.users
              : response;
          if (!Array.isArray(users)) return null;
          const user = users.find(
            (entry) => typeof entry?.id === 'string' && entry.id.toLowerCase() === userId,
          );
          return typeof user?.name === 'string' ? user.name : null;
        }),
        catchError(() => of(null)),
      );

      return this.projects.getProjects().pipe(
        switchMap((projects) => {
          const projectTasks = projects.map((project) =>
            this.tasks.getTasks(project.id).pipe(
              map((tasks) => ({
                project,
                tasks: tasks.filter((task) => task.assignedToId?.toLowerCase() === userId),
                unavailable: false,
              })),
              catchError(() => of({ project, tasks: [], unavailable: true })),
            ),
          );

          return forkJoin({
            name,
            groups: projectTasks.length ? forkJoin(projectTasks) : of([]),
          }).pipe(
            map(({ name: assigneeName, groups }) => ({
              status: 'loaded' as const,
              name: assigneeName,
              ownedProjects: projects.filter((project) => project.ownerId.toLowerCase() === userId),
              assignments: groups.filter((group) => group.tasks.length),
              incomplete: groups.some((group) => group.unavailable),
            })),
          );
        }),
        catchError(() => of({ status: 'error' as const })),
        startWith({ status: 'loading' as const }),
      );
    }),
  );
}
