import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Location } from '@angular/common';
import { App as CapacitorApp } from '@capacitor/app';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit {
  title = 'api-lando-saber';
  private router = inject(Router);
  private location = inject(Location);
  private authService = inject(AuthService);

  ngOnInit(): void {
    const temaGuardado = localStorage.getItem('tema_apilando');
    if (temaGuardado && temaGuardado !== 'defecto') {
      document.body.classList.add(temaGuardado);
    }

    // 1. Si hay sesión guardada en caché local, entra directo al panel al instante
    const perfilCache = this.authService.getCachePerfil();
    const urlInicial = this.router.url.split('?')[0];
    if (perfilCache && (urlInicial === '/' || urlInicial === '/login' || urlInicial === '')) {
      this.router.navigate(['/panel']);
    }

    // 2. Confirma la sesión persistente en Firebase y actualiza los datos del usuario
    this.authService.escucharEstadoAutenticacion(async (user) => {
      const rutaActual = this.router.url.split('?')[0];

      if (user) {
        await this.authService.obtenerPerfilUsuario(user.uid, user.email || undefined);
        if (rutaActual === '/' || rutaActual === '/login' || rutaActual === '') {
          this.router.navigate(['/panel']);
        }
      } else {
        // Solo redirige al login si no hay sesión en Firebase ni respaldo local
        if (!this.authService.getCachePerfil() && rutaActual !== '/registro') {
          this.router.navigate(['/login']);
        }
      }
    });

    // 3. Manejo del botón atrás en Android
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      const urlActual = this.router.url.split('?')[0];
      const rutasRaiz = ['/panel', '/inicio', '/login', '/'];

      if (rutasRaiz.includes(urlActual)) {
        CapacitorApp.exitApp();
      } else if (canGoBack) {
        this.location.back();
      } else {
        this.router.navigate(['/panel']);
      }
    });
  }
}