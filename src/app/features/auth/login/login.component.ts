import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  errorMessage = signal('');

  async onSubmit() {
    this.loading.set(true);
    this.errorMessage.set('');

    try {
      // El login ahora espera internamente a que el usuario esté autenticado
      await this.authService.login(this.email, this.password);
      
      // Navegar después de que login confirme la autenticación
      await this.router.navigateByUrl('/inventory');
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al iniciar sesión. Por favor intenta de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
