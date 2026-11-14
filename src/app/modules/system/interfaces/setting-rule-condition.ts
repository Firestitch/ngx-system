/**
 * When a setting rule applies. Exactly one shape is set: a comparison against
 * another setting's current value (`setting` + `in`), or a combination of further
 * conditions (`allOf`, `anyOf`, `not`).
 */
export interface SettingRuleCondition {
  // Name of the setting to compare. It may belong to any group, not just the
  // group of the setting carrying the rule.
  setting?: string;
  // Holds when that setting's value is one of these, compared as strings
  in?: string[];
  allOf?: SettingRuleCondition[];
  anyOf?: SettingRuleCondition[];
  not?: SettingRuleCondition;
}
