import { ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnInit, inject } from '@angular/core';

import { FsClipboard } from '@firestitch/clipboard';
import { MatDialog } from '@angular/material/dialog';
import { parse } from '@firestitch/date';
import { FsMessage } from '@firestitch/message';
import { FsPrompt } from '@firestitch/prompt';

import { Observable } from 'rxjs';

import { SettingData } from '../../data';
import { SettingInterfaceType } from '../../enums';
import { MatAccordion, MatExpansionPanel, MatExpansionPanelHeader, MatExpansionPanelTitle } from '@angular/material/expansion';
import { MatIconButton, MatButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatIcon } from '@angular/material/icon';
import { NgClass } from '@angular/common';
import { MatFormField, MatLabel, MatHint, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { MatSelect } from '@angular/material/select';
import { MatOption } from '@angular/material/core';
import { FsDatePickerModule } from '@firestitch/datepicker';
import { FsColorPickerModule } from '@firestitch/colorpicker';
import { FsFileModule } from '@firestitch/file';
import { FsLabelModule } from '@firestitch/label';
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
        MatButton,
        KeyNameValuePipe,
        LinkifyPipe,
    ],
})
export class SettingsComponent implements OnInit {
  private _message = inject(FsMessage);
  private _clipboard = inject(FsClipboard);
  private _prompt = inject(FsPrompt);
  private _dialog = inject(MatDialog);
  private _settingData = inject(SettingData);
  private _cdRef = inject(ChangeDetectorRef);


  /**
   * Optional overrides. The settings endpoints ship with the framework at a fixed
   * path (system/settings), so when one of these is left unset the component calls
   * that endpoint itself through SettingData and a consumer has to pass nothing.
   */
  @Input() public loadSettings: (query) => Observable<any[]>;
  @Input() public save: (group: string, values: Record<string, any>) => Observable<any>;
  @Input() public fileUpload: (setting, file: Blob) => Observable<any>;
  @Input() public fileDelete: (setting) => Observable<any>;

  public groupedSettings = [];
  public groups = [];
  public SettingInterfaceType = SettingInterfaceType;

  public ngOnInit(): void {
    this._loadSettings({ visible: true })
      .subscribe((settings) => {
        settings = settings
          .filter((setting) => {
            return setting.interfaceType !== SettingInterfaceType.None;
          })
          .map((setting) => {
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
          });

        this.groupedSettings = settings.reduce((accum, item) => {
          if(accum[item.group] === undefined) {
            accum[item.group] = [];
          }
          accum[item.group].push(item);

          return accum;
        }, {});
        
        this.groups = Object.keys(this.groupedSettings);
        this._cdRef.markForCheck();
      });
  }

  public export(event: UIEvent, settings): void {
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

  public import(event: UIEvent, group): void {
    event.stopPropagation();
    this._prompt.input({
      label: 'JSON Import',
      title: 'Import Settings',
      commitLabel: 'Import',
      required: true,
    }).subscribe((value: string) => {
      if (value) {
        try {
          const settings = this.groupedSettings[group];
          const data = JSON.parse(value);

          data.forEach((item) => {
            const setting = settings.find((s) => {
              return item.name === s.name;
            });

            if (setting) {
              Object.assign(setting, item);
            }
          });

          this._cdRef.markForCheck();
        } catch (e) {
          this._message.error(e);
        }
      }
    });
  }

  /**
   * Opens the long-form setup steps for settings that carry them. The inline hint
   * covers what the field is; this covers work that has to happen elsewhere before
   * a value can even be obtained.
   */
  public openInstructions(setting): void {
    this._dialog.open(SettingInstructionsComponent, {
      // Sized by its content rather than fixed: instructions run from a couple of
      // sentences to a dozen steps, and a fixed height leaves the short ones mostly
      // empty. The caps stop a long one from filling the screen edge to edge.
      maxWidth: '80vw',
      maxHeight: '80vh',
      data: { setting },
    });
  }

  public saveGroup(group): void {
    const settings = this.groupedSettings[group];
    const values = settings.reduce((result, value) => {
      return (result[value.name] = value.value, result);
    }, {});

    this._save(group, values)
      .subscribe(() => {
        this._message.success('Changes Saved');
      });
  }

  /**
   * The X on a file setting. Persisted on its own because the bulk save deliberately
   * skips file settings — they have their own endpoint, and without this the field
   * only cleared on screen while the file stayed.
   */
  public removeFile(setting): void {
    this._fileDelete(setting)
      .subscribe((updated) => {
        setting.value = updated?.value ?? '';
        this._message.success('Changes Saved');
        this._cdRef.markForCheck();
      });
  }

  public selectFile(setting, file: Blob): void {
    this._fileUpload(setting, file)
      .subscribe((updated) => {
        setting.value = updated?.value ?? setting.value;
        this._message.success('Changes Saved');
        this._cdRef.markForCheck();
      });
  }

  private _loadSettings(query): Observable<any[]> {
    return this.loadSettings
      ? this.loadSettings(query)
      : this._settingData.gets(query);
  }

  private _save(group: string, values: Record<string, any>): Observable<any> {
    return this.save
      ? this.save(group, values)
      : this._settingData.bulk({ group, values });
  }

  private _fileUpload(setting, file: Blob): Observable<any> {
    return this.fileUpload
      ? this.fileUpload(setting, file)
      : this._settingData.fileUpload(setting.id, { file });
  }

  private _fileDelete(setting): Observable<any> {
    return this.fileDelete
      ? this.fileDelete(setting)
      : this._settingData.fileDelete(setting.id);
  }
}
