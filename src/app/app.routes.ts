import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Panel } from './pages/panel/panel';
import { Matematicas } from './pages/matematicas/matematicas';
import { Cuentos } from './pages/cuentos/cuentos';
import { Tutor } from './pages/tutor/tutor';
import { Ambiente } from './pages/ambiente/ambiente';
import { Escritura } from './pages/escritura/escritura';
import { Progreso } from './pages/progreso/progreso';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  { path: 'panel', component: Panel },
  { path: 'matematicas', component: Matematicas },
  { path: 'cuentos', component: Cuentos },
  { path: 'ambiente', component: Ambiente },
  { path: 'tutor-ia', component: Tutor },
  { path: 'escritura', component: Escritura },
  { path: 'progreso', component: Progreso },
  { path: '**', redirectTo: 'login' }
];