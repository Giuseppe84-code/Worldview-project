import { useEffect, useState } from "react";

export const FLIGHT_INTERVAL = 15_000;
export const SATELLITE_INTERVAL = 300_000;
export const EARTHQUAKE_INTERVAL = 120_000;
export const AIS_MAX_AGE = 45_000;

const REQUEST_TIMEOUT = 12_000;

export function usePollingFeed(load, onData, interval) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    let request;

    const poll = async () => {
      if (request) return;
      request = new AbortController();
      const timeout = setTimeout(() => request.abort(), REQUEST_TIMEOUT);
      try {
        const { records, partial = false, publishedAt } = await load(request.signal);
        if (!active) return;
        onData(records);
        setResult({ load, receivedAt: Date.now(), publishedAt, count: records.length, partial });
      } catch {
        if (!active) return;
        setResult(previous => ({
          ...(previous?.load === load ? previous : {}),
          load,
          failed: true,
        }));
      } finally {
        clearTimeout(timeout);
        request = null;
      }
    };

    poll();
    const timer = setInterval(poll, interval);
    return () => {
      active = false;
      clearInterval(timer);
      request?.abort();
    };
  }, [load, onData, interval]);

  return result?.load === load ? result : null;
}

export function pollingStatus(result, now, interval) {
  const receivedAt = result?.receivedAt;
  if (result?.failed) return { state: result.count ? "delayed" : "unavailable", receivedAt };
  if (receivedAt == null) return { state: "waiting" };

  const age = now - Math.min(receivedAt, result.publishedAt ?? receivedAt);
  const state = age >= interval * 3 ? "delayed"
    : result.partial ? "partial"
    : result.count === 0 ? "empty"
    : "updated";
  return { state, receivedAt };
}

export const FEED_LABELS = {
  updated: "Updated",
  empty: "No results",
  partial: "Partial data",
  delayed: "Delayed",
  unavailable: "Unavailable",
  waiting: "Waiting",
  "waiting-positions": "Waiting for positions",
  simulated: "Simulated",
  reference: "Reference layer",
};
