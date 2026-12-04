import { CronDisabledScope } from '../enums/cron-disabled-scope.enum';

export const CronDisabledScopes = [
  { name: 'Disabled', value: CronDisabledScope.Cron, background: '#e5e7eb' },
  { name: 'Disabled (system)', value: CronDisabledScope.System, background: '#fef3c7' },
];
