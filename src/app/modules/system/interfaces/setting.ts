import { SettingInterfaceType } from '../enums/setting-interface-type.enum';

import { SettingRule } from './setting-rule';


export interface Setting {
  id?: number;
  name?: string;
  label?: string;
  group?: string;
  // A list for a multi-select, a Date for date and time settings once parsed
  value?: string | number | string[] | Date;
  // Select options, keyed by the value stored for each
  values?: Record<string, string>;
  interfaceType?: SettingInterfaceType;
  // Short hint shown under the field
  instruction?: string;
  // Long-form setup steps, in markdown, opened from the field's help icon
  instructions?: string;
  rules?: SettingRule[];
  // A key, password or token: sent masked, and marked on the settings screen with a key chip
  secret?: boolean;
  // Stays in the environment it was saved in (cleared on a copy of another
  // environment's database): marked on the settings screen with an Environment lock chip
  environmentEnforced?: boolean;
}
