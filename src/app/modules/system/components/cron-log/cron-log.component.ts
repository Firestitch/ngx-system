import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';

import { MAT_DIALOG_DATA, MatDialog, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose } from '@angular/material/dialog';

import { FsListConfig, FsListModule } from '@firestitch/list';

import { of } from 'rxjs';

import { CronLogStates } from '../../consts/cron-log-states.const';
import { ProcessStates } from '../../consts/process-states.const';
import { indexNameValue } from '../../helpers/index-name-value';
import { Process } from '../../interfaces';
import { ProcessComponent } from '../process/process.component';
import { FsSkeletonModule } from '@firestitch/skeleton';
import { FsDialogModule } from '@firestitch/dialog';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FsLabelModule } from '@firestitch/label';
import { NgStyle } from '@angular/common';
import { FsDateModule } from '@firestitch/date';
import { MatButton } from '@angular/material/button';


@Component({
    templateUrl: './cron-log.component.html',
    styleUrls: ['./cron-log.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsSkeletonModule,
        FsDialogModule,
        MatDialogTitle,
        CdkScrollable,
        MatDialogContent,
        FsLabelModule,
        FsListModule,
        NgStyle,
        FsDateModule,
        MatDialogActions,
        MatButton,
        MatDialogClose,
    ],
})
export class CronLogComponent implements OnInit {

  public cronLog;
  public CronLogStates = indexNameValue(CronLogStates);
  public CronLogStateColors = {};
  public ProcessStates = indexNameValue(ProcessStates);
  public processListConfig: FsListConfig;

  private _data = inject(MAT_DIALOG_DATA);
  private _dialog = inject(MatDialog);

  public ngOnInit(): void {
    this.cronLog = this._data.cronLog;
    this.CronLogStateColors = CronLogStates
      .reduce((accum, cronLogState) => {
        accum[cronLogState.value] = cronLogState.color;

        return accum;
      }, {});

    this.processListConfig = {
      paging: false,
      status: false,
      fetch: () => of({ data: this.cronLog.processes }),
    };
  }

  public processOpen(process: Process): void {
    this._dialog.open(ProcessComponent, {
      data: {
        process,
      },
      width: '85%',
    });
  }
}
