import { Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { CreateTask } from '../tasks/create-task';
import { UsersService } from '../users/users.service';
import { Projects } from './projects';
import { ProjectsService } from './projects.service';

@Component({
  selector: 'app-create-task',
  template: '',
})
class CreateTaskStub {
  readonly projectId = input.required<string>();
}

describe('Projects', () => {
  it('displays the next page when the user clicks Next', async () => {
    const projects = Array.from({ length: 6 }, (_, index) => ({
      id: `project-${index + 1}`,
      name: `Project ${index + 1}`,
      description: null,
      ownerId: 'user-id',
      createdAt: '2026-01-01T00:00:00Z',
    }));

    const getOwnedProjectsPage = vi.fn((_userId: string, page: number, pageSize: number) =>
      of({
        items: projects.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        totalCount: projects.length,
      }),
    );

    await TestBed.configureTestingModule({
      imports: [Projects],
      providers: [
        { provide: AuthService, useValue: { userId: signal('user-id'), signedIn: signal(true) } },
        { provide: ProjectsService, useValue: { getOwnedProjectsPage } },
        { provide: UsersService, useValue: { getUsers: () => of([]) } },
      ],
    }).overrideComponent(Projects, {
      remove: { imports: [CreateTask] },
      add: { imports: [CreateTaskStub] },
    }).compileComponents();

    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('.project-card')).toHaveLength(5);
    expect(host.querySelector('.project-list')?.textContent).toContain('Project 1');

    const next = Array.from(host.querySelectorAll<HTMLButtonElement>('nav[aria-label="Project pages"] button'))
      .find((button) => button.textContent?.trim() === 'Next')!;
    next.click();
    await fixture.whenStable();

    expect(getOwnedProjectsPage).toHaveBeenLastCalledWith('user-id', 2, 5);
    expect(host.querySelectorAll('.project-card')).toHaveLength(1);
    expect(host.querySelector('.project-list')?.textContent).toContain('Project 6');
    expect(host.querySelector('nav[aria-label="Project pages"]')?.textContent).toContain('Page 2 of 2');
  });
});
