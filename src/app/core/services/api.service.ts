import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PageResponse, PageRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  get<T>(path: string, params?: Record<string, string | number | boolean>): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(`${this.baseUrl}${path}`, { params: this.buildParams(params) })
      .pipe(map(res => res.data));
  }

  getPage<T>(path: string, pageRequest: PageRequest, params?: Record<string, string | number | boolean>): Observable<PageResponse<T>> {
    const allParams: Record<string, string | number | boolean> = {
      page: pageRequest.page,
      size: pageRequest.size,
      ...params,
    };
    if (pageRequest.sort) allParams['sort'] = pageRequest.sort;
    if (pageRequest.direction) allParams['direction'] = pageRequest.direction;

    return this.http
      .get<ApiResponse<any>>(`${this.baseUrl}${path}`, { params: this.buildParams(allParams) })
      .pipe(map(res => this.normalizePage<T>(res.data)));
  }

  /**
   * Normalizes Spring Boot Page responses.
   * Spring Boot 3.2+ nests metadata under "page": { totalElements, totalPages, size, number }
   * Older versions have them at the top level.
   */
  private normalizePage<T>(raw: any): PageResponse<T> {
    if (raw.page && typeof raw.page === 'object') {
      // Spring Boot 3.2+ format
      return {
        content: raw.content,
        totalElements: raw.page.totalElements,
        totalPages: raw.page.totalPages,
        size: raw.page.size,
        number: raw.page.number,
        first: raw.page.number === 0,
        last: raw.page.number >= raw.page.totalPages - 1,
        empty: raw.content?.length === 0,
      };
    }
    // Old flat format — pass through
    return raw;
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => res.data));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => res.data));
  }

  delete<T>(path: string): Observable<T> {
    return this.http
      .delete<ApiResponse<T>>(`${this.baseUrl}${path}`)
      .pipe(map(res => res.data));
  }

  patch<T>(path: string, body: unknown): Observable<T> {
    return this.http
      .patch<ApiResponse<T>>(`${this.baseUrl}${path}`, body)
      .pipe(map(res => res.data));
  }

  /** Escape hatch for verbs that need a body (e.g. DELETE with a reason). */
  request<T>(method: 'delete' | 'post' | 'put' | 'patch', path: string, body: unknown): Observable<T> {
    return this.http
      .request<ApiResponse<T>>(method, `${this.baseUrl}${path}`, { body })
      .pipe(map(res => res.data));
  }

  downloadBlob(path: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}${path}`, { responseType: 'blob' });
  }

  private buildParams(params?: Record<string, string | number | boolean>): HttpParams {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          httpParams = httpParams.set(key, String(value));
        }
      });
    }
    return httpParams;
  }
}
