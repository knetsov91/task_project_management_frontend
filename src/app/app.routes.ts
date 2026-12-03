import { Routes } from '@angular/router';
import { Projects } from './projects/projects';
import { Users } from './users/users';

export const routes: Routes = [
  { path: 'users', component: Users },
  { path: 'projects', component: Projects },
];
