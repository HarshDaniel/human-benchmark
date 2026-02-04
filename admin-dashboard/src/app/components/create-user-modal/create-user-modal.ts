import { Component, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-create-user-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-user-modal.html',
  styleUrl: './create-user-modal.css'
})
export class CreateUserModalComponent {
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<void>();

  username = '';
  email = '';
  password = '';
  isAdmin = false;
  loading = false;
  error = '';

  constructor(private authService: AuthService, private cdr: ChangeDetectorRef) { }

  async handleSubmit() {
    this.loading = true;
    this.error = '';

    try {
      const response = await this.authService.api('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          username: this.username,
          email: this.email,
          password: this.password,
          isAdmin: this.isAdmin
        }),
      });

      if (response.ok) {
        this.save.emit();
      } else {
        this.error = response.error || 'Failed to create user';
      }
    } catch {
      this.error = 'Cannot connect to server';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
