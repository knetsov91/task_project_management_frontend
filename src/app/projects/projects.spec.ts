import { Component, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
  let fixture: ComponentFixture<Projects>;
  let host: HTMLElement;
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

  beforeEach(async () => {
    getOwnedProjectsPage.mockClear();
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

    fixture = TestBed.createComponent(Projects);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  function nextPageButton(): HTMLButtonElement {
    return Array.from(host.querySelectorAll<HTMLButtonElement>('nav[aria-label="Project pages"] button'))
      .find((button) => button.textContent?.trim() === 'Next')!;
  }

  it('displays the next page when the user clicks Next', async () => {
    expect(host.querySelectorAll('.project-card')).toHaveLength(5);
    expect(host.querySelector('.project-list')?.textContent).toContain('Project 1');

    nextPageButton().click();
    await fixture.whenStable();

    expect(getOwnedProjectsPage).toHaveBeenLastCalledWith('user-id', 2, 5, '');
    expect(host.querySelectorAll('.project-card')).toHaveLength(1);
    expect(host.querySelector('.project-list')?.textContent).toContain('Project 6');
    expect(host.querySelector('nav[aria-label="Project pages"]')?.textContent).toContain('Page 2 of 2');
  });

    expect(getOwnedProjectsPage).toHaveBeenLastCalledWith('user-id', 1, 5, '');
  it('returns to the first page when the project page size changes', async () => {
    nextPageButton().click();
    await fixture.whenStable();
    expect(getOwnedProjectsPage).toHaveBeenLastCalledWith('user-id', 2, 5, '');

    const pageSize = host.querySelector<HTMLSelectElement>('label select')!;
    pageSize.value = '2';
    pageSize.dispatchEvent(new Event('change', { bubbles: true }));
    await fixture.whenStable();

    expect(getOwnedProjectsPage).toHaveBeenLastCalledWith('user-id', 1, 2, '');
    expect(host.querySelectorAll('.project-card')).toHaveLength(2);
    expect(host.querySelector('.project-list')?.textContent).toContain('Project 1');
    expect(host.querySelector('nav[aria-label="Project pages"]')?.textContent).toContain('Page 1 of 3');
  });
});
