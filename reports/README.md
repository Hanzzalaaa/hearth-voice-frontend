# Hearth test recordings

Six browser calls used synthetic caller speech with real voice and booking providers. The stereo FLAC files contain the caller on the left and assistant on the right. Select a recording below or use **Testing & Performance** in the frontend. If GitHub shows a binary file, choose **Download raw file**.

| Scenario | Observed outcome |
| --- | --- |
| [Normal booking](live/normal.flac) | The caller approved a plumbing appointment and the expected record was saved. |
| [Name correction](live/name.flac) | Changing Sam to Alex before approval produced the corrected record. |
| [Interruption](live/interrupt-before.flac) | Speech stopped, but the draft missed the time correction. |
| [Unclear speech](live/unclear.flac) | Hearth asked for clarification and saved no record. |
| [Earlier correction attempt](live/name-before.flac) | A year mismatch prevented completion. |
| [Interruption retry](live/retry.flac) | Hearth asked for an address before the interruption. No booking was saved. |

Two of five booking attempts completed, both with correct fields. The unclear request was a clarification test. These recordings predate later changes to the prompt, confirmation logic and connection setup.

## Response latency

| Measure | Samples | Median | p95 |
| --- | ---: | ---: | ---: |
| First audible response | 6 | 1.695 s | 1.990 s |
| First task-relevant response | 5 | 4.510 s | 6.040 s |
| Stop after interruption | 1 | 1.580 s | 1.580 s |
| Booking tool round trip | 9 | 2.246 s | 3.434 s |
| Connection setup | 6 | 4.863 s | 8.067 s |

[Aggregate measurements](live/summary.json) use the end of the target request as the starting point for the two response metrics. Audio boundaries were estimated from browser recordings and useful speech was identified with transcript guidance. One call had no useful response. The interruption metric starts at caller onset. Browser connection timing and backend tool durations use their own clocks. These small samples use nearest-rank p95 and do not measure physical speaker delay.

## Confirmation loop

An overly narrow approval check made the caller repeat a clear acceptance. We replayed the same 10 clear approvals and 12 unsafe replies with a simulated confirm decision to isolate the backend check.

| Offline check | [Before](evidence/confirmation-before.json) | [After](evidence/confirmation-after.json) |
| --- | ---: | ---: |
| Clear approvals accepted | 4/10 | 10/10 |
| Full recap requested again | 6/10 | 0/10 |
| Unsafe replies accepted | 0/12 | 0/12 |

[Reproduce the comparison](https://github.com/Hanzzalaaa/hearth-voice-backend#reproduce-the-confirmation-fix-offline). A separate synthetic correction test checked for stale replies when a slower earlier task finished late. Stale results fell from [30/30](evidence/before.json) to [0/30](evidence/after.json).
