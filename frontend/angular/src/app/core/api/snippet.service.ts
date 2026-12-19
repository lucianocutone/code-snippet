import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Snippet, SnippetInput } from '../models/snippet';

@Injectable({ providedIn: 'root' })
export class SnippetService {
  private readonly http = inject(HttpClient);
  // Il backend espone lista e creazione con lo slash finale.
  private readonly base = `${environment.apiUrl}/v1/api/snippets`;

  list() {
    return this.http.get<Snippet[]>(`${this.base}/`);
  }

  get(id: string) {
    return this.http.get<Snippet>(`${this.base}/${id}`);
  }

  create(snippet: SnippetInput) {
    return this.http.post<Snippet>(`${this.base}/`, snippet);
  }

  update(id: string, snippet: SnippetInput) {
    return this.http.put<Snippet>(`${this.base}/${id}`, snippet);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
