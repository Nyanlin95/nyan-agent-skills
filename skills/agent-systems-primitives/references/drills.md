# Failure drills

Use a fake clock, seeded randomness, isolated storage and a recording provider stub. Capture initial state, injected event order, final rows and external call count. Keep illustrative inputs separate from service defaults.

## Retry storm

Fail 100 clients together. Schedule four retries each at a 250 ms base and 4 s cap. Compare synchronized exponential delays with full jitter, equal jitter (half the delay plus a uniform draw over the other half) and decorrelated jitter (draw between base and three times the previous sleep, then cap). Accumulate each client's sleeps. Count all 400 arrivals in 250 ms buckets, extending the timeline through the last event. Compare peaks and spread across seeds. Avoid inferring in-flight concurrency from arrivals.

## Window boundary

Offer ten requests just before a ten-second boundary and ten just after it. Compare fixed windows, a rolling ten-second log and a full ten-token bucket refilling at one per second. Expect fixed windows to admit twenty and the strict log ten. Verify bucket admissions against elapsed refill. Repeat with steady and bursty input and race two workers for one remaining slot.

## Deadline waterfall

Give a safe read path 4,000 ms. Charge 40 ms ingress, 800 queue, 90 claim, 1,150 generation, two rounds of 900 timeout plus 320 backoff, 480 successful read and 120 commit. Without propagation expect 5,120 ms total and 1,120 ms overrun. With propagation refuse the second full attempt if it cannot fit. Check actual downstream cancellation and any late completion. Stall before token one and between chunks separately.

## Durable turn

| Inject | Inspect |
| --- | --- |
| Clean claim and success | Queued v1 to running v2 to done v3, one recorded effect and a replayable result |
| Lose the reply after commit | Same key and digest return the saved result, changed digest fails, effect count stays one |
| Pause A holding fence 101 until B claims 102 | Reject A's renewal and write even before B finishes. Inspect external calls separately. |
| Pause for approval across restart | No busy slot. Reject expired, changed or duplicate approvals. Resume once under fresh authority. |
| Repeat a worker crash on one malformed job | Isolate at the configured receive limit, preserve diagnostic links and let healthy jobs progress. |
| Crash the relay after broker acceptance | Reclaim and republish the same event without duplicating business work. |
| Revoke permission during provider cooldown | Wake without sending and record the refusal. |
| Process two unrelated turns together | Preserve distinct traces and exported links through delayed resolution. |
