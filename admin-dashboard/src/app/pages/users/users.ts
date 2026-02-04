import { Component, OnInit, EventEmitter, Output, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { EditUserModalComponent } from '../../components/edit-user-modal/edit-user-modal';
import { CreateUserModalComponent } from '../../components/create-user-modal/create-user-modal';
import type { User, Pagination } from '../../models/models';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule, EditUserModalComponent, CreateUserModalComponent],
  templateUrl: './users.html',
  styleUrl: './users.css'
})
export class UsersComponent implements OnInit {
  @Output() back = new EventEmitter<void>();
  @Output() logout = new EventEmitter<void>();

  users: User[] = [];
  pagination: Pagination | null = null;
  search = '';
  loading = true;
  error = '';
  editingUser: User | null = null;
  creatingUser = false;

  constructor(public authService: AuthService, private cdr: ChangeDetectorRef) { }

  ngOnInit() {
    this.loadUsers();
  }

  async loadUsers(page = 1, searchTerm = '') {
    this.loading = true;
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (searchTerm) params.append('search', searchTerm);

      const response = await this.authService.api<{ users: User[]; pagination: Pagination }>(`/admin/users?${params}`);
      if (response.status === 401 || response.status === 403) {
        this.logout.emit();
        return;
      }
      if (response.ok && response.data) {
        this.users = response.data.users;
        this.pagination = response.data.pagination;
      } else {
        this.error = 'Failed to load users';
      }
    } catch {
      this.error = 'Cannot connect to server';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  handleSearch() {
    this.loadUsers(1, this.search);
  }

  async handleDelete(user: User) {
    if (!confirm(`Delete ${user.username}? This will delete all their data.`)) return;

    try {
      const response = await this.authService.api(`/admin/users/${user.id}`, { method: 'DELETE' });
      if (response.ok) {
        this.loadUsers(this.pagination?.page || 1, this.search);
      } else {
        alert(response.error || 'Failed to delete user');
      }
    } catch {
      alert('Cannot connect to server');
    }
  }

  async handleToggleAdmin(user: User) {
    const action = user.is_admin ? 'remove admin from' : 'promote';
    if (!confirm(`${action} ${user.username}?`)) return;

    try {
      const response = await this.authService.api(`/admin/users/${user.id}/admin`, { method: 'PUT' });
      if (response.ok) {
        this.loadUsers(this.pagination?.page || 1, this.search);
      } else {
        alert(response.error || 'Failed to update admin status');
      }
    } catch {
      alert('Cannot connect to server');
    }
  }

  async handleResetProgress(user: User) {
    if (!confirm(`Reset all progress for ${user.username}? This will delete all their scores and cannot be undone.`)) return;

    try {
      const response = await this.authService.api<{ deletedScores: number }>(`/admin/users/${user.id}/progress`, { method: 'DELETE' });
      if (response.ok && response.data) {
        alert(`Successfully deleted ${response.data.deletedScores} scores for ${user.username}`);
        this.loadUsers(this.pagination?.page || 1, this.search);
      } else {
        alert(response.error || 'Failed to reset progress');
      }
    } catch {
      alert('Cannot connect to server');
    }
  }

  onEditSave() {
    this.editingUser = null;
    this.loadUsers(this.pagination?.page || 1, this.search);
  }

  onCreateSave() {
    this.creatingUser = false;
    this.loadUsers(1, this.search);
  }
}
