const TICK_LOG_COUNT = 1000;

export function repeatTick(
  tick: () => Promise<any>,
  opts?: {
    logger?: {
      log?: (msg: string) => void;
      error?: (msg: string) => void;
    }; // default: NONE
    delay?: number; // ms, default: 1000
  },
) {
  const log = opts?.logger?.log ?? console.log;
  const error = opts?.logger?.error ?? console.error;

  let delay = opts?.delay ?? 1000;
  if (delay === 0) delay = 100;

  let stopped = true;
  let cnt = 0;
  let running = false;

  const run = async () => {
    if (stopped) return;
    if (running) return;
    running = true;

    let shouldLog = cnt++ % TICK_LOG_COUNT === 0;
    if (shouldLog) log('tick start');

    const now = Date.now();
    await tick().catch((err) => {
      console.error(err.stack);
      error(`tick error: ${err.message}`);
      error(err);
    });

    const elapsed = Date.now() - now;
    if (elapsed > 15 * 1000) shouldLog = true;
    if (shouldLog) log(`tick finished in ${elapsed} ms`);

    running = false;
  };

  setInterval(run, delay).unref();

  return {
    stop() {
      stopped = true;
    },
    start() {
      stopped = false;
    },
    isStopped() {
      return stopped;
    },
  };
}

export function withTimeout<T>(
  p: (() => Promise<T>) | Promise<T>,
  opts?: {
    maxDelay: number; // default: 1000
    error?: Error; // default: new Error('Timeout')
  },
) {
  p = typeof p === 'function' ? p() : p;
  return new Promise<T>((_resolve, _reject) => {
    let resolved = false;
    const resolve = (v: T) => {
      if (resolved) return;
      resolved = true;
      _resolve(v);
    };
    const reject = (e: any) => {
      if (resolved) return;
      resolved = true;
      _reject(e);
    };

    setTimeout(() => reject(opts?.error ?? new Error('Timeout')), opts?.maxDelay ?? 1000).unref();

    p.then(resolve).catch(reject);
  });
}
