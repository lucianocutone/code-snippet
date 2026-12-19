import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '@ngx-translate/core';
import { Snippet, SnippetInput } from '../../core/models/snippet';

@Component({
  selector: 'app-snippet-form',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    TranslatePipe,
  ],
  template: `
    <h2 mat-dialog-title>
      {{ (snippet ? 'snippets.form.editTitle' : 'snippets.form.createTitle') | translate }}
    </h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content class="content">
        <mat-form-field>
          <mat-label>{{ 'snippets.form.title' | translate }}</mat-label>
          <input matInput formControlName="title" />
          @if (form.controls.title.hasError('required')) {
            <mat-error>{{ 'snippets.form.required' | translate }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>{{ 'snippets.form.description' | translate }}</mat-label>
          <textarea matInput rows="2" formControlName="description"></textarea>
        </mat-form-field>
        <mat-form-field>
          <mat-label>{{ 'snippets.form.language' | translate }}</mat-label>
          <input matInput formControlName="language" />
          @if (form.controls.language.hasError('required')) {
            <mat-error>{{ 'snippets.form.required' | translate }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>{{ 'snippets.form.code' | translate }}</mat-label>
          <textarea matInput rows="8" class="code" formControlName="code"></textarea>
          @if (form.controls.code.hasError('required')) {
            <mat-error>{{ 'snippets.form.required' | translate }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>{{ 'snippets.form.tags' | translate }}</mat-label>
          <input matInput formControlName="tags" />
        </mat-form-field>
        <mat-checkbox formControlName="isFavorite">{{
          'snippets.form.favorite' | translate
        }}</mat-checkbox>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>{{ 'common.cancel' | translate }}</button>
        <button mat-flat-button type="submit">{{ 'common.save' | translate }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .content {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: min(480px, 80vw);
    }
    .code {
      font-family: ui-monospace, monospace;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SnippetForm {
  protected readonly snippet = inject<Snippet | null>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<SnippetForm, SnippetInput>>(MatDialogRef);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: [this.snippet?.title ?? '', Validators.required],
    description: [this.snippet?.description ?? ''],
    language: [this.snippet?.language ?? '', Validators.required],
    code: [this.snippet?.code ?? '', Validators.required],
    tags: [(this.snippet?.tags ?? []).join(', ')],
    isFavorite: [this.snippet?.isFavorite ?? false],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ref.close({
      ...v,
      language: v.language.trim().toLowerCase(),
      tags: v.tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    });
  }
}
