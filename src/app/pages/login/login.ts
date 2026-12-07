import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { auth } from '../../firebase';
import { AuthService } from '../../services/auth.service';
import { FirebaseService } from '../../services/firebase.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);

  email = '';
  password = '';
  errorMsg = '';
  cargando = false;

  constructor(private authService: AuthService, private router: Router) {}

  async iniciarSesion() {
    if (this.cargando) return;
    const correoLimpio = this.email.trim().toLowerCase();

    if (!correoLimpio || !this.password) {
      this.errorMsg = 'Por favor completa tu correo y contraseña.';
      return;
    }

    this.cargando = true;
    this.errorMsg = '';

    try {
      await setPersistence(auth, browserLocalPersistence);
      const cred = await signInWithEmailAndPassword(auth, correoLimpio, this.password);
      const uidFinal = cred.user.uid;
      const hoy = this.firebaseService.obtenerFechaHoyISO();

      // Precarga local inmediata para entrar sin esperas
      const previoRaw = localStorage.getItem('usuario_apilando');
      let previo: any = null;
      if (previoRaw) {
        try {
          const parsed = JSON.parse(previoRaw);
          if ((parsed.email || parsed.correo || '').toLowerCase() === correoLimpio || parsed.uid === uidFinal) {
            previo = parsed;
          }
        } catch {}
      }

      if (!previo) {
        localStorage.setItem(
          'usuario_apilando',
          JSON.stringify({ uid: uidFinal, email: correoLimpio, correo: correoLimpio, nombre: correoLimpio.split('@')[0], edad: 7 })
        );
      }

      const sincronizarNube = async () => {
        let datosNube = await this.firebaseService.obtenerDatosUsuario(uidFinal, correoLimpio);
        if (!datosNube && uidFinal) {
          const nombreFallback = correoLimpio.split('@')[0] || 'Estudiante';
          datosNube = await this.firebaseService.inicializarUsuarioNuevo(
            uidFinal,
            nombreFallback,
            7,
            correoLimpio
          );
        }

        if (datosNube) {
          this.authService.setCachePerfil({
            nombre: datosNube.nombre,
            edad: datosNube.edad,
            email: correoLimpio,
            correo: correoLimpio,
            avatar: datosNube.avatarSeleccionado || 'avatar 1.png',
            rachaDias: Number(datosNube.racha ?? datosNube.rachaDias ?? 1),
            ultimoAcceso: datosNube.ultimoAcceso || datosNube.ultimaFechaConexion || hoy,
            puntos: Number(datosNube.puntos ?? 0),
            comprasIds: datosNube.comprasIds ?? datosNube.desbloqueados ?? [],
            articulosColocados: (datosNube.articulosColocados as any[]) ?? []
          });
          localStorage.setItem(
            'perfil_usuario',
            JSON.stringify({
              uid: uidFinal,
              nombre: datosNube.nombre,
              edad: datosNube.edad,
              correo: correoLimpio,
              avatar: datosNube.avatarSeleccionado
            })
          );
          if (datosNube.temaPastel) {
            localStorage.setItem('apilando_tema_pastel', datosNube.temaPastel);
            document.body.setAttribute('data-tema', datosNube.temaPastel);
          }
        }
      };

      // Espera máximo 500ms por Firestore; si tarda más, entra directo y sincroniza en vivo
      await Promise.race([
        sincronizarNube(),
        new Promise((resolve) => setTimeout(resolve, 500))
      ]);

      await this.router.navigate(['/panel']);
    } catch (err: any) {
      if (err?.code === 'auth/too-many-requests') {
        this.errorMsg = 'Demasiados intentos fallidos. Espera un momento e inténtalo de nuevo.';
      } else if (err?.code === 'auth/invalid-email') {
        this.errorMsg = 'El formato del correo electrónico no es válido.';
      } else if (
        err?.code === 'auth/invalid-credential' ||
        err?.code === 'auth/wrong-password' ||
        err?.code === 'auth/user-not-found'
      ) {
        this.errorMsg = 'Correo o contraseña incorrectos.';
      } else if (err?.code === 'auth/network-request-failed') {
        this.errorMsg = 'Sin conexión a internet. Verifica tu red e inténtalo de nuevo.';
      } else {
        this.errorMsg = 'No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.';
      }
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  fallbackLogo(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'https://api.iconify.design/twemoji:bear.svg';
  }
}
