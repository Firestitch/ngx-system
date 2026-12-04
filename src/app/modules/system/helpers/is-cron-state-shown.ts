import { CronState } from '../enums/cron-state.enum';


/**
 * Whether a cron's state is worth its word beside its disabled chip. A cron that
 * is doing nothing reads as the chip alone, "Disabled" or "Disabled (system)",
 * never "Idle" or "Disabled" twice; one running, queued, failed or being killed
 * keeps its word, so a run still going when crons were turned off can be seen
 * and killed.
 */
export function isCronStateShown(cron: { state: string, disabledScope?: string }): boolean {
  return !cron.disabledScope ||
    (cron.state !== CronState.Idle && cron.state !== CronState.Disabled);
}
