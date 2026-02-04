import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';
import { LoginComponent } from './pages/login/login';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { UsersComponent } from './pages/users/users';

type Page = 'dashboard' | 'users';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, LoginComponent, DashboardComponent, UsersComponent],
  template: `
    @if (!isAuthenticated()) {
      <app-login (login)="onLogin()" />
    } @else {
      @switch (currentPage()) {
        @case ('users') {
          <app-users
            (back)="currentPage.set('dashboard')"
            (logout)="onLogout()"
          />
        }
        @default {
          <app-dashboard
            (navigate)="onNavigate($event)"
            (logout)="onLogout()"
          />
        }
      }
    }
  `
})
export class App {
  isAuthenticated = signal(false);
  currentPage = signal<Page>('dashboard');

  constructor(private authService: AuthService) {
    this.isAuthenticated.set(this.authService.isAuthenticated());
  }

  onLogin() {
    this.isAuthenticated.set(true);
  }

  onLogout() {
    this.authService.removeToken();
    this.isAuthenticated.set(false);
    this.currentPage.set('dashboard');
  }

  onNavigate(page: string) {
    this.currentPage.set(page as Page);
  }
}
