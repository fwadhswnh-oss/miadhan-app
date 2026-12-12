import type { Plan } from './store';
export const pages: [number, number][] = require('../assets/library/pages.json');
export function quota(plan: Plan, day: number) {
  const deadline = plan.start + plan.duration - 1;
  const checked = plan.lastCheck >= day;
  const from = checked ? plan.lastFrom : plan.next;
  const days = Math.max(1, deadline - day + 1);
  const to = Math.min(604, from + Math.ceil((605 - from) / days) - 1);
  const complete = plan.next > 604;
  const done = plan.next - plan.first;
  const total = 605 - plan.first;
  return {
    days,
    from,
    to,
    deadline,
    checked,
    complete,
    done,
    total,
    percent: Math.round((100 * done) / total),
  };
}
