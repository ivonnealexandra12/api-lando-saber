import { Component, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Location } from '@angular/common';
import { App as CapacitorApp } from '@capacitor/app';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class AppComponent implements OnInit {
  title = 'api-lando-saber';

  constructor(
    private router: Router,
    private location: Location
  ) {}

  ngOnInit(): void {
    const temaGuardado = localStorage.getItem('tema_apilando');
    if (temaGuardado && temaGuardado !== 'defecto') {
      document.body.classList.add(temaGuardado);
    }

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