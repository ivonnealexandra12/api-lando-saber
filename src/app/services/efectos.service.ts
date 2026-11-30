import { Injectable } from '@angular/core';
import confetti from 'canvas-confetti';

@Injectable({
  providedIn: 'root'
})
export class EfectosService {
  private musicaFondo: HTMLAudioElement | null = null;
  public musicaActiva: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.musicaFondo = new Audio('musica-fondo.mp3');
      this.musicaFondo.loop = true;
      this.musicaFondo.volume = 0.35;
      this.musicaFondo.preload = 'auto';
    }
  }

  toggleMusica(): boolean {
    if (!this.musicaFondo) return false;

    if (this.musicaActiva) {
      this.musicaFondo.pause();
      this.musicaActiva = false;
    } else {
      if (this.musicaFondo.readyState === 0) {
        this.musicaFondo.load();
      }
      this.musicaFondo.play()
        .then(() => {
          this.musicaActiva = true;
        })
        .catch(() => {
          this.musicaActiva = false;
        });
    }
    return this.musicaActiva;
  }

  reproducirSonidoInsignia(): void {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16);
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.24);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {}
  }

  lanzarConfeti(): void {
    this.reproducirSonidoInsignia();
    try {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    } catch (e) {}
  }

  lanzarSuperCelebracion(): void {
    this.reproducirSonidoInsignia();
    try {
      confetti({ particleCount: 150, spread: 100, origin: { y: 0.5 } });
    } catch (e) {}
  }
}