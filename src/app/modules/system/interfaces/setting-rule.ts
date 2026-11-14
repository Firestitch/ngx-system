import { SettingRuleAction } from '../enums/setting-rule-action.enum';

import { SettingRuleCondition } from './setting-rule-condition';


/**
 * A behavior the backend declares on a setting. With `show`, the setting is only
 * shown while `when` holds against the values currently on screen.
 */
export interface SettingRule {
  action: SettingRuleAction;
  when: SettingRuleCondition;
}
