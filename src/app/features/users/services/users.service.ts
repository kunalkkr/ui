import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { UserResponse, CreateUserRequest, UpdateUserRequest, ModulePermissions, PageResponse, PageRequest } from '../../../core/models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly api = inject(ApiService);

  getUsers(pageRequest: PageRequest): Observable<PageResponse<UserResponse>> {
    return this.api.getPage<UserResponse>('/users', pageRequest);
  }

  getUser(id: string): Observable<UserResponse> {
    return this.api.get<UserResponse>(`/users/${id}`);
  }

  createUser(request: CreateUserRequest): Observable<UserResponse> {
    return this.api.post<UserResponse>('/users', request);
  }

  updateUser(id: string, request: UpdateUserRequest): Observable<UserResponse> {
    return this.api.put<UserResponse>(`/users/${id}`, request);
  }

  deleteUser(id: string): Observable<void> {
    return this.api.delete<void>(`/users/${id}`);
  }

  getModules(): Observable<ModulePermissions[]> {
    return this.api.get<ModulePermissions[]>('/users/modules');
  }
}
