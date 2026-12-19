import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SnippetService } from '../../core/api/snippet.service';
import { Snippet, SnippetInput } from '../../core/models/snippet';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { SnippetForm } from './snippet-form';

@Component({
  selector: 'app-snippet-list',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    TranslatePipe,
  ],
  templateUrl: './snippet-list.html',
  styleUrl: './snippet-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnippetList {
  private readonly api = inject(SnippetService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  protected readonly snippets = signal<Snippet[]>([]);
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly tag = signal('');
  protected readonly onlyFavorites = signal(false);

  protected readonly tags = computed(() =>
    [...new Set(this.snippets().flatMap((s) => s.tags ?? []))].sort(),
  );

  // Il backend non espone filtri: ricerca, tag e preferiti si applicano sul client.
  protected readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const tag = this.tag();
    const fav = this.onlyFavorites();
    return this.snippets().filter(
      (s) =>
        (!fav || s.isFavorite) &&
        (!tag || (s.tags ?? []).includes(tag)) &&
        (!q ||
          [s.title, s.description, s.language].some((f) => (f ?? '').toLowerCase().includes(q))),
    );
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (list) => {
        this.snippets.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notify('snippets.loadError');
      },
    });
  }

  protected create(): void {
    this.openForm(null);
  }

  protected edit(snippet: Snippet): void {
    this.openForm(snippet);
  }

  private openForm(snippet: Snippet | null): void {
    this.dialog
      .open<SnippetForm, Snippet | null, SnippetInput>(SnippetForm, {
        data: snippet,
        width: '560px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((input) => {
        if (!input) return;
        const req = snippet ? this.api.update(snippet.id, input) : this.api.create(input);
        req.subscribe({
          next: () => {
            this.notify('snippets.saved');
            this.load();
          },
          error: () => this.notify('snippets.saveError'),
        });
      });
  }

  protected toggleFavorite(snippet: Snippet): void {
    const { id } = snippet;
    // PUT sostituisce l'intero snippet: si rimanda tutto, cambiando solo il preferito.
    const input: SnippetInput = {
      title: snippet.title,
      description: snippet.description,
      code: snippet.code,
      language: snippet.language,
      tags: snippet.tags,
      isFavorite: !snippet.isFavorite,
    };
    this.api.update(id, input).subscribe({
      next: (updated) => this.snippets.update((l) => l.map((s) => (s.id === id ? updated : s))),
      error: () => this.notify('snippets.saveError'),
    });
  }

  protected remove(snippet: Snippet): void {
    const message = this.translate.instant('snippets.confirmDelete', { title: snippet.title });
    this.dialog
      .open<ConfirmDialog, { message: string }, boolean>(ConfirmDialog, { data: { message } })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.api.delete(snippet.id).subscribe({
          next: () => {
            this.snippets.update((l) => l.filter((s) => s.id !== snippet.id));
            this.notify('snippets.deleted');
          },
          error: () => this.notify('snippets.deleteError'),
        });
      });
  }

  protected async copy(snippet: Snippet): Promise<void> {
    await navigator.clipboard.writeText(snippet.code);
    this.notify('snippets.copied');
  }

  private notify(key: string): void {
    this.snack.open(this.translate.instant(key), undefined, { duration: 3000 });
  }
}
