import { Component, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent {
  @Output() login = new EventEmitter<void>();

  username = '';
  password = '';
  error = '';
  loading = false;

  constructor(private authService: AuthService, private cdr: ChangeDetectorRef) { }

  async handleSubmit() {
    this.error = '';
    this.loading = true;

    try {
      const response = await this.authService.api<{ token: string }>('/login', {
        method: 'POST',
        body: JSON.stringify({ username: this.username, password: this.password }),
      });

      if (response.ok && response.data?.token) {
        const token = response.data.token;

        if (!token || typeof token !== 'string') {
          this.error = 'Invalid token received from server';
          return;
        }

        const parts = token.split('.');
        if (parts.length !== 3) {
          this.error = 'Invalid token format';
          return;
        }

        try {
          const payload = JSON.parse(atob(parts[1]));

          if (!payload || typeof payload !== 'object') {
            this.error = 'Invalid token payload';
            return;
          }

          if (!payload.isAdmin) {
            this.error = 'Access denied. Admin privileges required.';
            return;
          }

          this.authService.setToken(token);
          this.login.emit();
        } catch {
          this.error = 'Failed to validate token. Please try again.';
        }
      } else {
        this.error = response.error || 'Login failed';
      }
    } catch {
      this.error = 'Cannot connect to server';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
