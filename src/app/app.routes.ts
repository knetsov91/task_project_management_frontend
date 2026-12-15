import { Routes } from '@angular/router';
import { Login } from './auth/login';
import { Register } from './auth/register';
import { Projects } from './projects/projects';
import { Users } from './users/users';

export const routes: Routes = [
  { path: 'users', component: Users },
  { path: 'projects', component: Projects },
  { path: 'register', component: Register },
  { path: 'login', component: Login },
];
