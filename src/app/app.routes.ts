import { Routes } from '@angular/router';
import { adminGuard } from './auth/admin.guard';
import { Login } from './auth/login';
import { Home } from './home/home';
import { Register } from './auth/register';
import { Projects } from './projects/projects';
import { Users } from './users/users';
import { Assignee } from './users/assignee';

export const routes: Routes = [
  { path: '', component: Home, pathMatch: 'full' },
  { path: 'users', component: Users, canActivate: [adminGuard] },
  { path: 'projects', component: Projects },
  { path: 'users/:userId', component: Assignee },
  { path: 'register', component: Register },
  { path: 'login', component: Login },
];
