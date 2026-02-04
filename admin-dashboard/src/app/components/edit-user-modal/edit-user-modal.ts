import { Component, EventEmitter, Input, Output, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import type { User } from '../../models/models';

@Component({
  selector: 'app-edit-user-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-user-modal.html',
  styleUrl: './edit-user-modal.css'
})
export class EditUserModalComponent implements OnInit {
  @Input() user!: User;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<void>();

  username = '';
  email = '';
  password = '';
  loading = false;
  error = '';

  constructor(private authService: AuthService, private cdr: ChangeDetectorRef) { }

  ngOnInit() {
    this.username = this.user.username;
    this.email = this.user.email || '';
  }

  async handleSubmit() {
    this.loading = true;
    this.error = '';

    try {
      const body: Record<string, string> = {};
      if (this.username !== this.user.username) body['username'] = this.username;
      if (this.email !== (this.user.email || '')) body['email'] = this.email;
      if (this.password) body['password'] = this.password;

      const response = await this.authService.api(`/admin/users/${this.user.id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });

      if (response.ok) {
        this.save.emit();
      } else {
        this.error = response.error || 'Failed to update user';
      }
    } catch {
      this.error = 'Cannot connect to server';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
