import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Form, FormControl, FormGroup, FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface LoginForm {
  email: string;
  password: string;
}

interface LoginFormGroup {
  email: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  fb = inject(NonNullableFormBuilder);

  loginForm: FormGroup<LoginFormGroup> = this.fb.group({
    email: this.fb.control('', [Validators.required, Validators.email]),
    password: this.fb.control('', [Validators.required, Validators.minLength(6)])
  });

  loading = signal(false);
  errorMessage = signal('');

  get email() {
    return this.loginForm.controls.email;
  }

  get password() {
    return this.loginForm.controls.password;
  }

  getErrorMessage(controlName: 'email' | 'password'): string {
    const control = this.loginForm.controls[controlName];
    if (!control.errors || !control.touched) return '';

    if (control.errors['required']) {
      return controlName === 'email' ? 'El correo es requerido' : 'La contraseña es requerida';
    }
    if (control.errors['email']) {
      return 'El correo no es válido';
    }
    if (control.errors['minlength']) {
      return 'La contraseña debe tener al menos 6 caracteres';
    }
    return '';
  }

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set('');

    try {
      // El login ahora espera internamente a que el usuario esté autenticado
      const { email, password } = this.loginForm.getRawValue();
      await this.authService.login(email, password);
      
      // Navegar después de que login confirme la autenticación
      await this.router.navigateByUrl('/inventory');
    } catch (error: any) {
      this.errorMessage.set(error.message || 'Error al iniciar sesión. Por favor intenta de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
