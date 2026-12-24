import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { ButtonComponent } from './button/button.component';
import { LucideAngularModule, Package, Grid3x3, LogOut, Sparkles, Truck, Users } from 'lucide-angular';

/** Pantallas del menú y el permiso que pide cada una. */
const LINKS = [
  { path: '/inventory', label: 'Productos', icon: Package, permission: 'catalog.view' },
  { path: '/categories', label: 'Categorías', icon: Grid3x3, permission: 'catalog.view' },
  { path: '/customers', label: 'Clientes', icon: Users, permission: 'customers.view' },
  { path: '/suppliers', label: 'Proveedores', icon: Truck, permission: 'suppliers.manage' },
];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent, LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  // Icons
  readonly LogOut = LogOut;
  readonly Sparkles = Sparkles;

  authService = inject(AuthService);
  links = computed(() => LINKS.filter((l) => this.authService.can(l.permission)));
  private router = inject(Router);

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/auth/login']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
