import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MatIconButton, MatButton } from '@angular/material/button';
import { MatOption } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import {
  MatAccordion,
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle,
} from '@angular/material/expansion';
import { MatFormField, MatLabel, MatHint, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';

import { FsChipModule } from '@firestitch/chip';
import { FsClipboard } from '@firestitch/clipboard';
import { FsColorPickerModule } from '@firestitch/colorpicker';
import { parse } from '@firestitch/date';
import { FsDatePickerModule } from '@firestitch/datepicker';
import { FsFileModule } from '@firestitch/file';
import { FsLabelModule } from '@firestitch/label';
import { FsMessage } from '@firestitch/message';
import { FsPrompt } from '@firestitch/prompt';

import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { SettingData } from '../../data';
import { SettingInterfaceType } from '../../enums';
import { isSettingShown } from '../../helpers/is-setting-shown';
import { Setting } from '../../interfaces';
import { KeyNameValuePipe } from '../../pipes/key-name-value.pipe';
import { LinkifyPipe } from '../../pipes/linkify.pipe';
import { SettingInstructionsComponent } from '../setting-instructions/setting-instructions.component';


@Component({
  selector: 'fs-system-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    MatIconButton,
    MatTooltip,
    MatIcon,
    NgClass,
    MatFormField,
    MatLabel,
    MatInput,
    FormsModule,
    MatHint,
    MatSuffix,
    MatSelect,
    MatOption,
    FsDatePickerModule,
    FsColorPickerModule,
    FsFileModule,
    FsLabelModule,
    FsChipModule,
    MatButton,
    KeyNameValuePipe,
    LinkifyPipe,
  ],
})
export class SettingsComponent implements OnInit {

  /**
   * Optional overrides. The settings endpoints ship with the framework at a fixed
   * path (system/settings), so when one of these is left unset the component calls
   * that endpoint itself through SettingData and a consumer has to pass nothing.
   */
  public loadSettings = input<(query) => Observable<any[]>>();
  public save = input<(group: string, values: Record<string, any>) => Observable<any>>();
  public fileUpload = input<(setting: Setting, file: Blob) => Observable<any>>();
  public fileDelete = input<(setting: Setting) => Observable<any>>();

  // Every loaded setting by group, hidden ones included: save, export and import
  // always work on the whole group.
  public groupedSettings = computed(() => {
    return this._settings().reduce((accum: Record<string, Setting[]>, setting: Setting) => {
      if (accum[setting.group] === undefined) {
        accum[setting.group] = [];
      }
      accum[setting.group].push(setting);

      return accum;
    }, {});
  });

  // The settings whose show-when rules hold right now, by group. A group left with
  // nothing to show is dropped rather than rendered as an empty panel.
  public shownSettings = computed(() => {
    const values = this._values();

    return Object.entries(this.groupedSettings())
      .reduce((accum: Record<string, Setting[]>, [group, settings]: [string, Setting[]]) => {
        const shown = settings.filter((setting: Setting) => isSettingShown(setting, values));

        return shown.length ? { ...accum, [group]: shown } : accum;
      }, {});
  });

  public shownGroups = computed(() => Object.keys(this.shownSettings()));
  public SettingInterfaceType = SettingInterfaceType;

  private _message = inject(FsMessage);
  private _clipboard = inject(FsClipboard);
  private _prompt = inject(FsPrompt);
  private _dialog = inject(MatDialog);
  private _settingData = inject(SettingData);
  private _destroyRef = inject(DestroyRef);
  private _settings = signal<Setting[]>([]);

  // The current value of every loaded setting by name, unsaved edits included. Rules
  // are evaluated against this, so it is refreshed on every edit: switching a setting
  // shows or hides the settings that depend on it before anything is saved.
  private _values = signal<Map<string, Setting['value']>>(new Map());

  public ngOnInit(): void {
    this._loadSettings({ visible: true })
      .pipe(
        tap((settings: Setting[]) => {
          this._settings.set(settings
            .filter((setting: Setting) => setting.interfaceType !== SettingInterfaceType.None)
            .map((setting: Setting) => this._parseValue(setting)));
          this._refreshValues();
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  /**
   * A value typed, picked or uploaded. It refreshes the values the rules read, so the
   * settings that depend on this one show or hide straight away.
   */
  public changeValue(setting: Setting, value: Setting['value']): void {
    setting.value = value;
    this._refreshValues();
  }

  public export(event: UIEvent, settings: Setting[]): void {
    event.stopPropagation();
    const data = settings.map((setting) => {
      return {
        name: setting.name,
        value: setting.value,
        group: setting.group,
      };
    });

    this._clipboard.copy(JSON.stringify(data));
    this._message.success('Copied to clipboard');
  }

  public import(event: UIEvent, group: string): void {
    event.stopPropagation();
    this._prompt.input({
      label: 'JSON Import',
      title: 'Import Settings',
      commitLabel: 'Import',
      required: true,
    })
      .pipe(
        tap((value: string) => this._importSettings(group, value)),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  /**
   * Opens the long-form setup steps for settings that carry them. The inline hint
   * covers what the field is; this covers work that has to happen elsewhere before
   * a value can even be obtained.
   */
  public openInstructions(setting: Setting): void {
    this._dialog.open(SettingInstructionsComponent, {
      // Sized by its content rather than fixed: instructions run from a couple of
      // sentences to a dozen steps, and a fixed height leaves the short ones mostly
      // empty. The caps stop a long one from filling the screen edge to edge.
      maxWidth: '80vw',
      maxHeight: '80vh',
      data: { setting },
    });
  }

  public saveGroup(group: string): void {
    const settings = this.groupedSettings()[group];
    const values = settings.reduce((result, value) => {
      return (result[value.name] = value.value, result);
    }, {});

    this._save(group, values)
      .pipe(
        tap(() => this._message.success('Changes Saved')),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  /**
   * The X on a file setting. Persisted on its own because the bulk save deliberately
   * skips file settings — they have their own endpoint, and without this the field
   * only cleared on screen while the file stayed.
   */
  public removeFile(setting: Setting): void {
    this._fileDelete(setting)
      .pipe(
        tap((updated: Setting) => {
          this.changeValue(setting, updated?.value ?? '');
          this._message.success('Changes Saved');
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  public selectFile(setting: Setting, file: Blob): void {
    this._fileUpload(setting, file)
      .pipe(
        tap((updated: Setting) => {
          this.changeValue(setting, updated?.value ?? setting.value);
          this._message.success('Changes Saved');
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe();
  }

  private _parseValue(setting: Setting): Setting {
    switch (setting.interfaceType) {
      case SettingInterfaceType.Date:
      case SettingInterfaceType.Time:
        return {
          ...setting,
          value: parse(setting.value),
        };

      case SettingInterfaceType.SelectMultiple:
        return {
          ...setting,
          value: Array.isArray(setting.value) ? setting.value : [],
        };
    }

    return setting;
  }

  private _refreshValues(): void {
    this._values.set(new Map(this._settings()
      .map((setting: Setting): [string, Setting['value']] => [setting.name, setting.value])));
  }

  // Applies a pasted export to the group's settings by name; names not in the group
  // are skipped.
  private _importSettings(group: string, json: string): void {
    if (!json) {
      return;
    }

    try {
      const settings = this.groupedSettings()[group];

      JSON.parse(json).forEach((item: Setting) => {
        const setting = settings.find((s: Setting) => item.name === s.name);

        if (setting) {
          Object.assign(setting, item);
        }
      });

      this._refreshValues();
    } catch (e) {
      this._message.error(e);
    }
  }

  private _loadSettings(query): Observable<any[]> {
    return this.loadSettings()
      ? this.loadSettings()(query)
      : this._settingData.gets(query);
  }

  private _save(group: string, values: Record<string, any>): Observable<any> {
    return this.save()
      ? this.save()(group, values)
      : this._settingData.bulk({ group, values });
  }

  private _fileUpload(setting: Setting, file: Blob): Observable<any> {
    return this.fileUpload()
      ? this.fileUpload()(setting, file)
      : this._settingData.fileUpload(setting.id, { file });
  }

  private _fileDelete(setting: Setting): Observable<any> {
    return this.fileDelete()
      ? this.fileDelete()(setting)
      : this._settingData.fileDelete(setting.id);
  }
}
