import { SettingRuleAction } from '../enums/setting-rule-action.enum';
import { Setting } from '../interfaces/setting';
import { SettingRule } from '../interfaces/setting-rule';
import { SettingRuleCondition } from '../interfaces/setting-rule-condition';


/**
 * Whether a setting passes its declared show-when rules, given the current value of
 * every loaded setting by name (unsaved edits included).
 *
 * A setting with no rules is always shown; one with several `show` rules is shown
 * only while all of them hold. Anything this version does not understand, an unknown
 * action or a condition shape it does not recognise, is ignored rather than allowed
 * to hide the setting, so a newer backend can never make a setting disappear here.
 */
export function isSettingShown(
  setting: Setting,
  values: Map<string, Setting['value']>,
): boolean {
  const rules = Array.isArray(setting.rules) ? setting.rules : [];

  // A rule whose condition cannot be decided (null) is ignored: it never hides
  return rules
    .filter((rule: SettingRule) => rule?.action === SettingRuleAction.Show)
    .every((rule: SettingRule) => evaluateCondition(rule.when, values) ?? true);
}

/**
 * True or false when the condition can be decided, null when it contains a shape
 * this version does not recognise. An unknown part only decides the result when the
 * known parts cannot: an allOf with a false member is false whatever the unknown
 * says, but not(unknown) stays unknown instead of flipping into "hide".
 */
function evaluateCondition(
  condition: SettingRuleCondition,
  values: Map<string, Setting['value']>,
): boolean | null {
  if (!condition || typeof condition !== 'object') {
    return null;
  }

  if (Array.isArray(condition.allOf)) {
    return combine(
      condition.allOf.map((item: SettingRuleCondition) => evaluateCondition(item, values)),
      false,
    );
  }

  if (Array.isArray(condition.anyOf)) {
    return combine(
      condition.anyOf.map((item: SettingRuleCondition) => evaluateCondition(item, values)),
      true,
    );
  }

  if ('not' in condition) {
    const result = evaluateCondition(condition.not, values);

    return result === null ? null : !result;
  }

  if (typeof condition.setting === 'string' && Array.isArray(condition.in)) {
    return valueIn(values.get(condition.setting), condition.in);
  }

  return null;
}

// allOf is decided by any false member and anyOf by any true one. Short of that, an
// unknown member leaves the whole combination unknown.
function combine(results: (boolean | null)[], decisive: boolean): boolean | null {
  if (results.includes(decisive)) {
    return decisive;
  }

  if (results.includes(null)) {
    return null;
  }

  return !decisive;
}

// A multi-select matches when any one of its selections is listed
function valueIn(value: Setting['value'], list: unknown[]): boolean {
  const listed = list.map(toComparable);
  const candidates: unknown[] = Array.isArray(value) ? value : [value];

  return candidates.some((candidate: unknown) => listed.includes(toComparable(candidate)));
}

// The API sends the same value as 1 or "1", and an unset one as null, so every
// value is compared as a string, with null and undefined as the empty string.
function toComparable(value: unknown): string {
  return value === null || value === undefined ? '' : String(value);
}
