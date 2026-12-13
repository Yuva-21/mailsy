/**
 * A tiny task registry for the boot preloader.
 *
 * Any work that must finish before the first meaningful paint (critical API
 * calls, data fetches, client-side setup) can register itself here. The
 * preloader waits until the registry is empty, so its duration reflects real
 * loading work instead of a hard-coded timer.
 */

const pending = new Set<string>();

export function beginLoadingTask(id: string) {
  pending.add(id);
}

export function endLoadingTask(id: string) {
  pending.delete(id);
}

export function trackLoadingTask<T>(id: string, task: Promise<T>): Promise<T> {
  beginLoadingTask(id);
  return task.finally(() => endLoadingTask(id));
}

export function pendingLoadingTasks() {
  return pending.size;
}
