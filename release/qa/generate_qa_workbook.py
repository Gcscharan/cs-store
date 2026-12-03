#!/usr/bin/env python3
"""
Vyapara Setu — Master Manual QA Workbook Generator
===================================================

Generates a COMPLETE, atomic manual-QA workbook (.xlsx) for the entire
Vyapara Setu platform (mobile customer/delivery/admin app + backend).

Design principles
-----------------
* Source-derived taxonomy: modules -> sub-modules -> features, each carrying
  real screen / component / API / controller / route / collection / slice /
  endpoint / socket / notification / offline-queue / background-task metadata
  taken from the repository (see release/MOBILE_QA_PLAN.md and the route/model
  listings).
* Atomic decomposition: every feature is exploded into one row PER test
  dimension (positive, negative, validation, loading, error, retry, offline,
  permission, lifecycle, idempotency, security, recovery ...). One business
  expectation == one row. Tests are NEVER merged to reduce count.
* Unique, stable Test Numbers: PREFIX-000001 ... never reused.
* Multi-sheet workbook: overview, master execution sheet, per-domain sheets,
  bug tracker, release dashboard (with live formulas), and test metrics.
* Auto-split: if the master sheet would exceed MAX_ROWS_PER_SHEET it is split
  across multiple workbooks while preserving global numbering and cross-links.

Run:
    release/qa/.venv/bin/python release/qa/generate_qa_workbook.py
"""

from __future__ import annotations

import datetime as _dt
import os
from dataclasses import dataclass, field
from typing import Dict, List, Optional

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, ColorScaleRule

# --------------------------------------------------------------------------- #
# Output configuration
# --------------------------------------------------------------------------- #
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
WORKBOOK_BASENAME = "Vyapara_Setu_Master_QA_Workbook"
MAX_ROWS_PER_SHEET = 60000          # master-sheet split threshold (Excel hard cap ~1,048,576)
GENERATED_AT = _dt.datetime.now().strftime("%Y-%m-%d %H:%M")

# --------------------------------------------------------------------------- #
# Master column set (every column requested in the brief)
# --------------------------------------------------------------------------- #
COLUMNS: List[str] = [
    "Test Number", "Parent Module", "Sub Module", "Feature", "Sub Feature",
    "Business Journey", "Screen Name", "Component", "API", "Backend Controller",
    "Backend Route", "Database Collection", "Redux Slice", "RTK Query Endpoint",
    "Socket Event", "Notification Event", "Offline Queue", "Background Task",
    "Dependencies", "Preconditions", "Test Priority", "Business Criticality",
    "Risk", "Severity if Failed", "Manual/Automation", "Estimated Minutes",
    "Platform", "Android", "iOS", "Web", "Backend", "Admin", "Delivery",
    "Build Number", "Environment", "Test Title", "Objective", "Detailed Steps",
    "Expected Result", "Actual Result", "Status", "Pass", "Fail", "Blocked",
    "Skipped", "Not Executed", "Bug ID", "Bug Severity", "Developer",
    "Retest Status", "Regression Status", "Execution Date", "Tester", "Device",
    "OS Version", "Network", "GPS", "Camera", "Microphone",
    "Notification Permission", "Location Permission", "Storage Permission",
    "Internet Type", "Battery %", "Memory", "CPU", "Logs Attached",
    "Video Attached", "HAR Attached", "Backend Logs", "Console Logs",
    "Screenshot Before", "Screenshot During", "Screenshot After",
    "PNG Before", "PNG During", "PNG After", "Video Before", "Video During",
    "Video After", "Screen Recording", "Database Snapshot Before",
    "Database Snapshot After", "API Snapshot Before", "API Snapshot After",
    "Database Before", "Database After", "API Request", "API Response",
    "Comments", "Notes", "Retest Notes", "Release Blocker",
    "Production Blocker", "Sign Off",
]
COL_INDEX = {name: i for i, name in enumerate(COLUMNS)}

# --------------------------------------------------------------------------- #
# Test dimension templates.
# Each template = an atomic expectation applied to a feature of a given "kind".
# Fields: key, suffix, title, objective, steps, expected, priority, severity,
#         domains (which thematic sheets it also belongs to)
# --------------------------------------------------------------------------- #
@dataclass(frozen=True)
class Dim:
    key: str
    suffix: str
    title: str
    objective: str
    steps: str
    expected: str
    priority: str = "P2"
    severity: str = "Major"
    domains: tuple = ()


def _S(*lines: str) -> str:
    return " | ".join(lines)


# Screen / navigation dimensions ------------------------------------------------
SCREEN_DIMS = [
    Dim("nav", "navigate", "Navigate to {feature}",
        "Verify {feature} is reachable from its documented entry point.",
        _S("1. From the entry point, trigger navigation to {screen}.",
           "2. Wait for the screen to mount."),
        "{screen} opens without crash; header/title correct; back affordance present.",
        "P1", "Critical"),
    Dim("render", "render", "{feature} renders correctly",
        "Verify all static UI of {feature} renders.",
        _S("1. Open {screen}.", "2. Inspect every label, icon, button, image."),
        "All UI elements render; no overlap/clipping; no missing assets; correct theme.",
        "P2", "Major"),
    Dim("loading", "loading-state", "{feature} loading state",
        "Verify a loading indicator is shown while data loads.",
        _S("1. Open {screen} on a throttled (slow 3G) network.",
           "2. Observe the period before data arrives."),
        "A skeleton/spinner is shown; no blank flash; no premature empty state.",
        "P2", "Major", ("Performance",)),
    Dim("empty", "empty-state", "{feature} empty state",
        "Verify the empty state when no data exists.",
        _S("1. Open {screen} for an account/context with zero items.",
           "2. Observe the rendered state."),
        "A friendly empty state with guidance/CTA is shown; no error; no infinite spinner.",
        "P2", "Major", ("Edge Cases",)),
    Dim("error", "error-state", "{feature} error state",
        "Verify error handling when the backing request fails.",
        _S("1. Force the backing API to fail (5xx / network drop).",
           "2. Open {screen}."),
        "A clear error message + Retry are shown; no crash; no fake/empty success.",
        "P1", "Critical", ("Recovery",)),
    Dim("back", "back-navigation", "{feature} back navigation",
        "Verify back/hardware-back returns to the correct previous screen.",
        _S("1. Open {screen}.", "2. Press in-app back, then OS/hardware back."),
        "Returns to the correct prior screen; no double-pop; no stuck modal.",
        "P2", "Major"),
    Dim("rotation", "rotation", "{feature} rotation",
        "Verify layout + state survive device rotation.",
        _S("1. Open {screen}.", "2. Rotate portrait<->landscape with data entered."),
        "Layout reflows correctly; entered data and scroll position preserved.",
        "P3", "Minor"),
    Dim("bg_resume", "background-resume", "{feature} background then resume",
        "Verify state restores after backgrounding the app.",
        _S("1. Open {screen} with state.", "2. Background app 60s.", "3. Resume."),
        "Screen restores prior state; data refreshes if stale; no crash.",
        "P2", "Major", ("Recovery",)),
    Dim("kill_restart", "kill-restart", "{feature} kill and restart",
        "Verify deep-state recovery after a cold kill.",
        _S("1. Open {screen}.", "2. Kill the app from recents.", "3. Relaunch."),
        "App relaunches to a safe state; persisted data intact; no corruption.",
        "P2", "Major", ("Recovery",)),
    Dim("deep_link", "deep-link", "{feature} deep-link entry",
        "Verify the screen opens correctly via deep link/notification tap.",
        _S("1. Trigger the deep link/notification that targets {screen}.",
           "2. From cold start and from warm start."),
        "Correct screen opens with correct params from both cold and warm start.",
        "P1", "Critical", ("Deep Links",)),
    Dim("a11y", "accessibility", "{feature} accessibility",
        "Verify basic accessibility (labels, contrast, touch targets, scaling).",
        _S("1. Enable screen reader + large font.", "2. Traverse {screen}."),
        "Interactive elements have labels; targets >=44px; text scales; contrast ok.",
        "P3", "Minor"),
]

FORM_DIMS = [
    Dim("val_required", "validate-required", "{feature} required-field validation",
        "Verify required fields are enforced.",
        _S("1. Open {screen}.", "2. Submit with required fields empty."),
        "Inline errors on each empty required field; submit blocked.",
        "P1", "Critical", ("Edge Cases",)),
    Dim("val_format", "validate-format", "{feature} format validation",
        "Verify format validation (email/phone/pincode/number).",
        _S("1. Enter malformed values in each formatted field.", "2. Submit."),
        "Each malformed field shows a specific format error; submit blocked.",
        "P2", "Major", ("Edge Cases",)),
    Dim("val_max", "validate-max-length", "{feature} max-length / bounds",
        "Verify max-length and numeric bounds are enforced.",
        _S("1. Enter over-long text and out-of-range numbers.", "2. Submit."),
        "Input is capped or rejected with a clear message; no overflow/crash.",
        "P2", "Major", ("Edge Cases",)),
    Dim("val_special", "validate-special-chars", "{feature} special chars / injection",
        "Verify special characters & injection payloads are handled safely.",
        _S("1. Enter emoji, RTL, <script>, ${}, SQL/NoSQL payloads.", "2. Submit."),
        "Input is sanitized/escaped; stored & displayed safely; no injection.",
        "P1", "Critical", ("Security", "Edge Cases")),
    Dim("submit_success", "submit-success", "{feature} successful submit",
        "Verify a valid submission succeeds end-to-end.",
        _S("1. Fill all fields with valid data.", "2. Submit and wait."),
        "Loading shown; success state/toast; data persisted in backend; navigation correct.",
        "P1", "Critical"),
    Dim("submit_error", "submit-error", "{feature} submit error handling",
        "Verify backend errors on submit are surfaced.",
        _S("1. Force backend to reject (validation/5xx).", "2. Submit valid-looking data."),
        "Specific error shown; form data preserved; Retry possible; no fake success.",
        "P1", "Critical", ("Recovery",)),
    Dim("submit_loading", "submit-loading", "{feature} submit in-flight",
        "Verify the in-flight submit state prevents double submit.",
        _S("1. Submit on a slow network.", "2. Tap submit repeatedly."),
        "Button disabled/spinner during request; exactly one request fired.",
        "P1", "Critical", ("Edge Cases",)),
    Dim("state_persist", "state-persistence", "{feature} draft persistence",
        "Verify partially entered data survives background/navigation per design.",
        _S("1. Enter partial data.", "2. Background or navigate away and return."),
        "Draft restored where intended; no silent data loss.",
        "P3", "Minor"),
]

LIST_DIMS = [
    Dim("list_render", "list-render", "{feature} list renders",
        "Verify list items render with correct fields.",
        _S("1. Open {screen} with multiple items.", "2. Inspect a sample of rows."),
        "All rows render correct data; images load; no key/duplication glitches.",
        "P2", "Major"),
    Dim("list_loading", "list-loading", "{feature} list loading",
        "Verify loading state for the list.",
        _S("1. Open {screen} on slow network."),
        "Skeleton/spinner shown; no blank flash.",
        "P2", "Major", ("Performance",)),
    Dim("list_empty", "list-empty", "{feature} list empty",
        "Verify empty list state.",
        _S("1. Open {screen} with no items."),
        "Empty state with guidance shown; no error/spinner.",
        "P2", "Major", ("Edge Cases",)),
    Dim("list_pagination", "list-pagination", "{feature} pagination / infinite scroll",
        "Verify pagination loads further pages without duplicates.",
        _S("1. Open {screen} with > one page.", "2. Scroll to end repeatedly."),
        "Next pages append; no duplicates/gaps; end-of-list handled; no jank.",
        "P2", "Major", ("Performance", "Edge Cases")),
    Dim("list_refresh", "pull-to-refresh", "{feature} pull to refresh",
        "Verify pull-to-refresh refetches.",
        _S("1. Open {screen}.", "2. Pull down to refresh."),
        "Refresh indicator shown; data refetched; state consistent.",
        "P3", "Minor"),
    Dim("list_error", "list-error", "{feature} list error + retry",
        "Verify list error state and retry.",
        _S("1. Force the list API to fail.", "2. Open {screen}.", "3. Tap Retry."),
        "Error + Retry shown; retry refetches successfully.",
        "P1", "Critical", ("Recovery",)),
    Dim("list_item_tap", "item-tap", "{feature} item tap navigation",
        "Verify tapping an item opens the correct detail.",
        _S("1. Tap a list item."),
        "Correct detail screen opens with the right entity.",
        "P2", "Major"),
]

ACTION_DIMS = [
    Dim("act_success", "action-success", "{feature} succeeds",
        "Verify the action completes successfully.",
        _S("1. Trigger {feature} under valid conditions.", "2. Wait for completion."),
        "Action succeeds; UI reflects new state; backend state updated.",
        "P1", "Critical"),
    Dim("act_loading", "action-loading", "{feature} in-flight state",
        "Verify the in-flight/disabled state during the action.",
        _S("1. Trigger {feature} on a slow network."),
        "Control shows progress and is disabled until completion.",
        "P2", "Major"),
    Dim("act_error", "action-error", "{feature} failure handling",
        "Verify failure of the action is surfaced.",
        _S("1. Force the backing request to fail.", "2. Trigger {feature}."),
        "Clear error; safe rollback of optimistic UI; Retry available.",
        "P1", "Critical", ("Recovery",)),
    Dim("act_retry", "action-retry", "{feature} retry",
        "Verify retry after a transient failure succeeds.",
        _S("1. Fail once, then restore connectivity.", "2. Retry {feature}."),
        "Retry succeeds; no duplicate side effects.",
        "P2", "Major", ("Recovery",)),
    Dim("act_double_tap", "double-tap", "{feature} double-tap / rapid repeat",
        "Verify rapid repeated triggering does not double-execute.",
        _S("1. Trigger {feature} twice in quick succession."),
        "Exactly one effect; idempotent; no duplicate records/charges.",
        "P1", "Critical", ("Edge Cases", "Regression")),
]

API_DIMS = [
    Dim("api_200", "api-happy", "{api} happy path 2xx",
        "Verify the endpoint returns correct data for a valid request.",
        _S("1. Send a well-formed authorized request to {route}.",
           "2. Inspect response body & status."),
        "2xx with correct schema/values; side effects correct & persisted.",
        "P1", "Critical", ("APIs",)),
    Dim("api_401", "api-auth", "{api} unauthenticated rejected",
        "Verify the endpoint rejects missing/invalid tokens.",
        _S("1. Call {route} with no token and with a malformed token."),
        "401 Unauthorized; no data leak; no side effects.",
        "P1", "Critical", ("APIs", "Security")),
    Dim("api_403", "api-authz", "{api} wrong-role rejected",
        "Verify role authorization on {route}.",
        _S("1. Call {route} authenticated as a role that must not access it."),
        "403 Forbidden; action not performed.",
        "P1", "Critical", ("APIs", "Security", "Permissions")),
    Dim("api_idor", "api-ownership-idor", "{api} ownership / IDOR",
        "Verify a user cannot access another user's resource.",
        _S("1. As user A, request user B's resource id on {route}."),
        "403/404; B's data never returned or mutated.",
        "P1", "Critical", ("APIs", "Security")),
    Dim("api_400", "api-validation", "{api} input validation",
        "Verify request validation rejects malformed bodies/params.",
        _S("1. Send missing/typed-wrong/out-of-range fields to {route}."),
        "400 with field-level errors; nothing persisted.",
        "P1", "Critical", ("APIs", "Edge Cases")),
    Dim("api_404", "api-not-found", "{api} not-found handling",
        "Verify unknown ids are handled.",
        _S("1. Call {route} with a non-existent id."),
        "404 (or empty) with clear message; no 500.",
        "P2", "Major", ("APIs", "Edge Cases")),
    Dim("api_replay", "api-idempotency", "{api} replay / idempotency",
        "Verify replaying the same request does not duplicate effects.",
        _S("1. Send the identical mutating request to {route} twice."),
        "Single net effect; idempotency key / unique index protects state.",
        "P1", "Critical", ("APIs", "Recovery", "Regression")),
    Dim("api_injection", "api-injection", "{api} injection safety",
        "Verify NoSQL/operator injection is blocked.",
        _S("1. Send operator-injection ($gt/$ne) & oversized payloads to {route}."),
        "Payload rejected/sanitized; no auth bypass; no mass-assignment.",
        "P1", "Critical", ("APIs", "Security")),
    Dim("api_ratelimit", "api-rate-limit", "{api} rate limiting",
        "Verify abusive request rates are throttled where applicable.",
        _S("1. Burst many requests to {route} from one client."),
        "429 after the configured threshold; buckets reset correctly.",
        "P2", "Major", ("APIs", "Security", "Performance")),
    Dim("api_5xx", "api-server-error", "{api} server-error handling",
        "Verify the client handles a 5xx from {route} gracefully.",
        _S("1. Force {route} to 500.", "2. Exercise the calling UI."),
        "Client shows error + retry; no crash; no fake success.",
        "P2", "Major", ("APIs", "Recovery")),
]

PAYMENT_DIMS = [
    Dim("pay_init", "init", "Payment initiation",
        "Verify a payment order is created before gateway open.",
        _S("1. Proceed to pay from checkout."),
        "Order + Razorpay order created server-side; amount matches cart exactly.",
        "P0", "Critical", ("Payments",)),
    Dim("pay_upi", "upi-success", "UPI payment success",
        "Verify a successful UPI payment converges the order to PAID.",
        _S("1. Pay via UPI and approve in the PSP app."),
        "Payment captured; order PAID exactly once; receipt/notification sent.",
        "P0", "Critical", ("Payments",)),
    Dim("pay_card", "card-success", "Card payment success",
        "Verify a successful card payment.",
        _S("1. Pay via card (3DS where applicable)."),
        "Payment captured; order PAID exactly once.",
        "P0", "Critical", ("Payments",)),
    Dim("pay_nb", "netbanking-success", "Netbanking payment success",
        "Verify a successful netbanking payment.",
        _S("1. Pay via netbanking."),
        "Payment captured; order PAID exactly once.",
        "P1", "Critical", ("Payments",)),
    Dim("pay_cod", "cod", "COD order placement",
        "Verify COD order placement path.",
        _S("1. Choose COD and place the order."),
        "Order created as COD/unpaid; no gateway; COD gate set for delivery.",
        "P1", "Critical", ("Payments",)),
    Dim("pay_fail", "failure", "Payment failure",
        "Verify a failed/declined payment is handled.",
        _S("1. Force a declined payment."),
        "Order stays unpaid; clear failure UI; no inventory leak; retry offered.",
        "P0", "Critical", ("Payments", "Recovery")),
    Dim("pay_retry", "retry-success", "Payment failure then retry success",
        "Verify retry after failure succeeds without duplicate charge.",
        _S("1. Fail a payment.", "2. Retry and succeed."),
        "Single successful charge; order PAID once; no duplicate order.",
        "P0", "Critical", ("Payments", "Recovery")),
    Dim("pay_timeout", "timeout", "Payment timeout",
        "Verify a gateway timeout/abandonment is reconciled.",
        _S("1. Abandon the gateway / let it time out."),
        "Order not falsely PAID; stuck-payment scanner reconciles; user can retry.",
        "P0", "Critical", ("Payments", "Recovery")),
    Dim("pay_killed", "app-killed-recovery", "App killed mid-payment recovery",
        "Verify webhook-driven convergence when the app is killed mid-pay.",
        _S("1. Kill the app after PSP debits but before client callback.",
           "2. Let the webhook arrive.", "3. Reopen the app."),
        "Webhook converges order to PAID; client reflects PAID on reopen; no double charge.",
        "P0", "Critical", ("Payments", "Recovery")),
    Dim("pay_dup_webhook", "duplicate-webhook", "Duplicate webhook idempotency",
        "Verify duplicate Razorpay webhooks do not double-process.",
        _S("1. Deliver the same signed webhook twice."),
        "Processed once (ProcessedEvent); stays PAID; no double credit/charge.",
        "P0", "Critical", ("Payments", "Recovery", "Regression")),
    Dim("pay_sig", "signature-verify", "Webhook signature verification",
        "Verify webhook signature is enforced.",
        _S("1. Deliver an unsigned/forged webhook."),
        "Rejected; order state unchanged.",
        "P0", "Critical", ("Payments", "Security")),
    Dim("pay_double_tap", "double-tap-pay", "Double-tap Pay safety",
        "Verify rapid double tap on Pay does not create two orders/charges.",
        _S("1. Tap Pay twice rapidly."),
        "One order, one charge; second tap ignored/deduped.",
        "P0", "Critical", ("Payments", "Edge Cases")),
    Dim("pay_refund", "refund", "Refund processing",
        "Verify a refund is initiated and tracked.",
        _S("1. Trigger a refund (cancellation/return)."),
        "Refund created once; amount correct; status tracked; customer notified.",
        "P0", "Critical", ("Payments", "Recovery")),
    Dim("pay_reconcile", "reconciliation", "Payment reconciliation job",
        "Verify reconciliation corrects mismatched states.",
        _S("1. Create a PSP/DB mismatch.", "2. Run reconciliation."),
        "States converge to the source of truth; audit log written.",
        "P1", "Critical", ("Payments", "Recovery")),
    Dim("pay_amount_tamper", "amount-tamper", "Amount tamper protection",
        "Verify client cannot change the charged amount.",
        _S("1. Tamper amount in the pay request."),
        "Server recomputes amount from cart; tampered amount rejected.",
        "P0", "Critical", ("Payments", "Security")),
]

REALTIME_DIMS = [
    Dim("rt_connect", "socket-connect", "{feature} socket connect",
        "Verify the socket connects and authenticates.",
        _S("1. Open {screen} with connectivity."),
        "Socket connects, authenticates, and joins the correct room.",
        "P1", "Critical", ("Sockets",)),
    Dim("rt_update", "socket-update", "{feature} live update received",
        "Verify live updates render in real time.",
        _S("1. Trigger a server-side change for the tracked entity."),
        "UI updates within seconds without manual refresh.",
        "P1", "Critical", ("Sockets",)),
    Dim("rt_reconnect", "socket-reconnect", "{feature} socket reconnect",
        "Verify reconnect after a connection drop.",
        _S("1. Drop the network briefly, then restore."),
        "Socket reconnects; missed state re-synced; no duplicate handlers.",
        "P1", "Critical", ("Sockets", "Recovery")),
    Dim("rt_polling", "polling-fallback", "{feature} polling fallback",
        "Verify polling fallback when the socket is unavailable.",
        _S("1. Block the socket transport entirely."),
        "Polling provides updates (rider/ETA/status); UI stays current.",
        "P1", "Critical", ("Sockets", "Recovery")),
    Dim("rt_stale", "stale-drop", "{feature} stale/out-of-order drop",
        "Verify stale or out-of-order events are ignored.",
        _S("1. Replay an older event after a newer one."),
        "Older event ignored; UI never regresses to stale state.",
        "P2", "Major", ("Sockets", "Edge Cases")),
    Dim("rt_terminal", "terminal-state", "{feature} terminal state handling",
        "Verify terminal states stop updates cleanly.",
        _S("1. Drive the entity to a terminal state (delivered/cancelled)."),
        "Updates stop; socket leaves room; UI shows final state.",
        "P2", "Major", ("Sockets",)),
]

OFFLINE_DIMS = [
    Dim("off_enqueue", "offline-enqueue", "{feature} enqueues offline",
        "Verify the action is queued while offline.",
        _S("1. Go offline.", "2. Trigger {feature}."),
        "Action queued with an 'offline/queued' indicator; no error toast.",
        "P1", "Critical", ("Offline",)),
    Dim("off_persist", "offline-persist-restart", "{feature} queue survives restart",
        "Verify the queue persists across an app kill.",
        _S("1. Queue offline.", "2. Kill & relaunch the app."),
        "Queued action restored from storage intact.",
        "P1", "Critical", ("Offline", "Recovery")),
    Dim("off_replay", "offline-replay-fifo", "{feature} replays in order on reconnect",
        "Verify FIFO replay when connectivity returns.",
        _S("1. Queue several actions offline.", "2. Reconnect."),
        "Actions replay in order; server state converges correctly.",
        "P1", "Critical", ("Offline", "Recovery")),
    Dim("off_dedup", "offline-dedup", "{feature} replay dedup / no dupes",
        "Verify replay does not create duplicates.",
        _S("1. Queue the same action; reconnect; observe server."),
        "Exactly one net effect; deduped by action key.",
        "P1", "Critical", ("Offline", "Regression")),
    Dim("off_backoff", "offline-retry-backoff", "{feature} retry & give-up",
        "Verify failed replays retry then give up after the cap.",
        _S("1. Make replay fail repeatedly."),
        "Retries up to the cap (3), then drops with telemetry; queue not stuck.",
        "P2", "Major", ("Offline", "Recovery")),
]

BG_DIMS = [
    Dim("bg_fg", "location-foreground", "Foreground location updates",
        "Verify foreground location streaming during an active route.",
        _S("1. Start an active route with location permission granted."),
        "Location updates stream to backend at the expected cadence.",
        "P1", "Critical", ("Background Tasks",)),
    Dim("bg_bg", "location-background", "Background location updates",
        "Verify background location continues when app is backgrounded.",
        _S("1. Start a route.", "2. Background the app / lock the device."),
        "Background task keeps posting locations (Android); iOS prompts honored.",
        "P1", "Critical", ("Background Tasks",)),
    Dim("bg_mock", "mocked-gps-reject", "Mocked-GPS rejection",
        "Verify mocked/spoofed GPS is rejected.",
        _S("1. Enable a mock-location provider.", "2. Move on an active route."),
        "Mocked coordinates rejected; rider flagged; real fix required.",
        "P1", "Critical", ("Background Tasks", "Security")),
    Dim("bg_422", "location-422-stop", "422 stops & clears route",
        "Verify a 422 from the location endpoint stops & clears the route.",
        _S("1. Have the backend return 422 for a location post."),
        "Background task stops; local route cleared; user informed.",
        "P2", "Major", ("Background Tasks", "Recovery")),
    Dim("bg_offline", "location-offline-queue", "Location offline queue on failure",
        "Verify location posts queue when offline and flush on reconnect.",
        _S("1. Lose connectivity during a route.", "2. Reconnect."),
        "Locations queued offline then flushed in order on reconnect.",
        "P2", "Major", ("Background Tasks", "Offline")),
    Dim("bg_perm_revoke", "location-permission-revoke", "Location permission revoked mid-route",
        "Verify revoking location permission mid-route is handled.",
        _S("1. Start a route.", "2. Revoke location permission in OS settings."),
        "App detects revocation; stops task; prompts re-grant; no silent failure.",
        "P1", "Critical", ("Background Tasks", "Permissions")),
]

PERMISSION_DIMS = [
    Dim("perm_grant", "permission-grant", "{feature} permission granted",
        "Verify the happy path when the permission is granted.",
        _S("1. Trigger the {perm} permission prompt.", "2. Grant it."),
        "Feature works; permission state persisted.",
        "P1", "Critical", ("Permissions",)),
    Dim("perm_deny", "permission-deny", "{feature} permission denied",
        "Verify graceful handling when the permission is denied.",
        _S("1. Trigger the {perm} prompt.", "2. Deny it."),
        "Clear rationale + path to settings; feature degrades gracefully; no crash.",
        "P1", "Critical", ("Permissions",)),
    Dim("perm_revoke", "permission-revoke", "{feature} permission revoked while in use",
        "Verify revoking the {perm} permission while using the feature.",
        _S("1. Grant {perm}, start using the feature.",
           "2. Revoke {perm} in OS settings, return to app."),
        "App detects revocation and recovers; no crash; re-prompt offered.",
        "P2", "Major", ("Permissions",)),
    Dim("perm_settings", "permission-open-settings", "{feature} open settings deep link",
        "Verify the 'open settings' affordance after permanent denial.",
        _S("1. Permanently deny {perm}.", "2. Tap the in-app 'Open Settings'."),
        "OS settings open to the app; returning re-checks the permission.",
        "P3", "Minor", ("Permissions", "Deep Links")),
]

# Map "kind" -> dimension list
KIND_DIMS: Dict[str, List[Dim]] = {
    "screen": SCREEN_DIMS,
    "form": FORM_DIMS,
    "list": LIST_DIMS,
    "action": ACTION_DIMS,
    "api": API_DIMS,
    "payment": PAYMENT_DIMS,
    "realtime": REALTIME_DIMS,
    "offline": OFFLINE_DIMS,
    "background": BG_DIMS,
    "permission": PERMISSION_DIMS,
}


# --------------------------------------------------------------------------- #
# Feature model
# --------------------------------------------------------------------------- #
@dataclass
class Feature:
    module: str                 # Parent Module
    submodule: str              # Sub Module
    name: str                   # Feature
    kinds: List[str]            # which dimension sets apply
    screen: str = ""
    component: str = ""
    api: str = ""
    controller: str = ""
    route: str = ""
    collection: str = ""
    slice: str = ""
    endpoint: str = ""
    socket: str = ""
    notification: str = ""
    offline_queue: str = ""
    background_task: str = ""
    journey: str = ""
    deps: str = ""
    pre: str = ""
    criticality: str = "Medium"
    risk: str = "Med"
    role: str = "Customer"      # Customer / Delivery / Admin / Backend / Guest
    platform: str = "Android,iOS"
    perm: str = ""              # permission name for permission kind
    prefix: str = "GEN"         # test-number prefix


# Convenience builders ------------------------------------------------------- #
def feat(**kw) -> Feature:
    return Feature(**kw)


TAXONOMY: List[Feature] = []


def add(features: List[Feature]):
    TAXONOMY.extend(features)


# =========================================================================== #
# GROUP A — Cross-cutting (Permissions, Session, Lifecycle)
# =========================================================================== #
add([
    feat(module="X1 Permissions", submodule="Notifications", name="Push notification permission",
         kinds=["permission"], perm="notifications", screen="App bootstrap",
         component="ExpoPushNotificationService", role="Customer", prefix="PERM",
         criticality="High", risk="Med", journey="Onboarding",
         pre="Fresh install"),
    feat(module="X1 Permissions", submodule="Microphone", name="Microphone permission for voice search",
         kinds=["permission"], perm="microphone", screen="SearchScreen",
         component="useVoiceSearch", role="Customer", prefix="PERM",
         criticality="High", risk="Med", journey="Search"),
    feat(module="X1 Permissions", submodule="Location", name="Location permission (foreground)",
         kinds=["permission"], perm="location", screen="DeliveryHomeTab",
         component="useDeliveryLocation", role="Delivery", prefix="PERM",
         criticality="Critical", risk="High", journey="Delivery"),
    feat(module="X1 Permissions", submodule="Location", name="Background location permission",
         kinds=["permission"], perm="background location", screen="DeliveryRouteScreen",
         component="backgroundLocationTask", role="Delivery", prefix="PERM",
         criticality="Critical", risk="High", journey="Delivery"),
    feat(module="X1 Permissions", submodule="Camera", name="Camera permission for KYC/selfie",
         kinds=["permission"], perm="camera", screen="DeliverySelfieScreen",
         component="DeliverySelfieScreen", role="Delivery", prefix="PERM",
         criticality="High", risk="Med", journey="KYC"),
    feat(module="X1 Permissions", submodule="Storage", name="Storage permission for document upload",
         kinds=["permission"], perm="storage", screen="DeliveryKYCScreen",
         component="DeliveryKYCScreen", role="Delivery", prefix="PERM",
         criticality="Med", risk="Med", journey="KYC"),

    feat(module="X5 Session", submodule="Token refresh", name="Access-token silent refresh",
         kinds=["action"], component="useAuthBootstrap", api="/api/auth/refresh",
         route="auth refresh", slice="auth", role="Customer", prefix="SESS",
         criticality="Critical", risk="High", journey="Session",
         pre="Logged in with an about-to-expire access token"),
    feat(module="X5 Session", submodule="Logout", name="Logout clears session & push token",
         kinds=["action"], component="AccountScreen", api="/api/auth/logout",
         route="auth logout", slice="auth", collection="UserSession,UserDeviceToken",
         role="Customer", prefix="SESS", criticality="Critical", risk="High",
         journey="Session"),
    feat(module="X5 Session", submodule="Suspended", name="Suspended account 403 handling",
         kinds=["action"], component="RootNavigator", role="Customer", prefix="SESS",
         criticality="High", risk="Med", journey="Session",
         pre="Account flagged suspended on backend"),
    feat(module="X5 Session", submodule="Expired", name="Expired/invalid session forced re-login",
         kinds=["action"], component="axiosBaseQuery", role="Customer", prefix="SESS",
         criticality="High", risk="High", journey="Session"),

    feat(module="X6 App Lifecycle", submodule="Cold start", name="Cold start routes to correct stack by role",
         kinds=["screen"], screen="RootNavigator", component="RootNavigator",
         slice="auth", role="Customer", prefix="LIFE", criticality="High", risk="Med",
         journey="Lifecycle"),
    feat(module="X6 App Lifecycle", submodule="Resume", name="Background/resume state restoration",
         kinds=["action"], component="App", role="Customer", prefix="LIFE",
         criticality="High", risk="Med", journey="Lifecycle"),
    feat(module="X6 App Lifecycle", submodule="Connectivity", name="Connectivity banner & reconnect",
         kinds=["action"], component="useConnectivityCheck,GlobalConnectivityBanner",
         role="Customer", prefix="LIFE", criticality="High", risk="High",
         journey="Offline"),
])

# =========================================================================== #
# GROUP B — Customer
# =========================================================================== #
add([
    # 01 Authentication
    feat(module="01 Authentication", submodule="Login", name="Phone/password login",
         kinds=["screen", "form"], screen="LoginScreen", component="LoginScreen",
         api="/api/auth/login", route="auth login", slice="auth", endpoint="login",
         collection="User,UserSession", role="Guest", prefix="AUTH",
         criticality="Critical", risk="High", journey="J1 Customer order"),
    feat(module="01 Authentication", submodule="Signup", name="Customer signup",
         kinds=["screen", "form"], screen="SignupScreen", component="SignupScreen",
         api="/api/auth/signup", route="auth signup", slice="auth",
         collection="PendingUser,User", role="Guest", prefix="AUTH",
         criticality="Critical", risk="High", journey="Onboarding"),
    feat(module="01 Authentication", submodule="OTP", name="OTP verification",
         kinds=["screen", "form", "action"], screen="OTPScreen", component="OTPScreen",
         api="/api/auth/verify-otp", route="auth verify-otp", slice="auth",
         collection="Otp", role="Guest", prefix="AUTH", criticality="Critical",
         risk="High", journey="Onboarding"),
    feat(module="01 Authentication", submodule="OTP", name="OTP resend & cooldown",
         kinds=["action"], screen="OTPScreen", component="OTPScreen",
         api="/api/auth/resend-otp", route="auth resend-otp", slice="auth",
         collection="Otp", role="Guest", prefix="AUTH", criticality="High",
         risk="Med", journey="Onboarding"),
    feat(module="01 Authentication", submodule="Google", name="Google sign-in onboarding (complete profile)",
         kinds=["screen", "form"], screen="OnboardingScreen", component="OnboardingScreen",
         slice="auth", role="Guest", prefix="AUTH", criticality="High", risk="Med",
         journey="Onboarding", pre="GOOGLE_AUTH_ONLY status"),
    feat(module="01 Authentication", submodule="Logout", name="Logout from account",
         kinds=["action"], screen="AccountScreen", component="AccountScreen",
         api="/api/auth/logout", route="auth logout", slice="auth", role="Customer",
         prefix="AUTH", criticality="High", risk="Med", journey="Session"),

    # 02 Home / Dashboard
    feat(module="02 Home", submodule="HomeScreen", name="Home feed (banners/categories/featured)",
         kinds=["screen", "list"], screen="HomeScreen", component="HomeScreen",
         api="/api/products,/api/categories", slice="productsApi", endpoint="getProducts",
         collection="Product", role="Customer", prefix="HOME", criticality="High",
         risk="Low", journey="J1 Customer order"),
    feat(module="02 Home", submodule="CustomerDashboard", name="Customer dashboard",
         kinds=["screen"], screen="CustomerDashboardScreen", component="CustomerDashboardScreen",
         role="Customer", prefix="HOME", criticality="Med", risk="Low", journey="Home"),

    # 03 Categories
    feat(module="03 Categories", submodule="CategoriesScreen", name="Browse categories",
         kinds=["screen", "list"], screen="CategoriesScreen", component="CategoriesScreen",
         api="/api/categories", slice="productsApi", endpoint="getCategories",
         collection="Product", role="Customer", prefix="CAT", criticality="Med",
         risk="Low", journey="J1 Customer order"),

    # 04 Search (+ voice)
    feat(module="04 Search", submodule="Text search", name="Text product search",
         kinds=["screen", "form", "list"], screen="SearchScreen", component="SearchScreen",
         api="/api/products/search", slice="productsApi", endpoint="searchProducts",
         collection="Product,ProductClick", role="Customer", prefix="SEARCH",
         criticality="High", risk="Med", journey="J1 Customer order"),
    feat(module="04 Search", submodule="Voice search", name="Voice search (SEARCH intent)",
         kinds=["action", "permission"], perm="microphone", screen="SearchScreen",
         component="useVoiceSearch", api="/api/voice", route="voiceRoutes",
         collection="VoiceMetrics,VoiceCorrection", role="Customer", prefix="SEARCH",
         criticality="High", risk="Med", journey="Voice search"),
    feat(module="04 Search", submodule="Voice search", name="Voice search (ADD_TO_CART intent)",
         kinds=["action"], screen="SearchScreen", component="useVoiceSearch",
         slice="cart", role="Customer", prefix="SEARCH", criticality="High",
         risk="Med", journey="Voice search"),
    feat(module="04 Search", submodule="Voice search", name="Voice search (FILTER intent)",
         kinds=["action"], screen="SearchScreen", component="extractVoiceFilters",
         role="Customer", prefix="SEARCH", criticality="High", risk="Med",
         journey="Voice search"),
    feat(module="04 Search", submodule="Recent searches", name="Recent searches & clear",
         kinds=["list", "action"], screen="SearchScreen", component="SearchScreen",
         role="Customer", prefix="SEARCH", criticality="Low", risk="Low", journey="Search"),

    # 05 Product list
    feat(module="05 Product List", submodule="ProductsListScreen", name="Products list with filters/sort",
         kinds=["screen", "list"], screen="ProductsListScreen", component="ProductsListScreen",
         api="/api/products", slice="productsApi", endpoint="getProducts",
         collection="Product", socket="product:update", role="Customer", prefix="PLIST",
         criticality="Med", risk="Low", journey="J1 Customer order"),

    # 06 Product detail
    feat(module="06 Product Detail", submodule="ProductDetailScreen", name="Product detail view",
         kinds=["screen"], screen="ProductDetailScreen", component="ProductDetailScreen",
         api="/api/products/:id", slice="productsApi", endpoint="getProductById",
         collection="Product,ProductVersion", socket="product:update", role="Customer",
         prefix="PDP", criticality="High", risk="Med", journey="J1 Customer order"),
    feat(module="06 Product Detail", submodule="ProductDetailScreen", name="Add to cart from PDP",
         kinds=["action"], screen="ProductDetailScreen", component="ProductDetailScreen",
         api="/api/cart", slice="cartApi", endpoint="addToCart", collection="Cart",
         offline_queue="offlineQueue", role="Customer", prefix="PDP",
         criticality="Critical", risk="High", journey="J1 Customer order"),
    feat(module="06 Product Detail", submodule="ProductDetailScreen", name="Share product",
         kinds=["action"], screen="ProductDetailScreen", component="Share",
         role="Customer", prefix="PDP", criticality="Low", risk="Low", journey="Sharing"),
    feat(module="06 Product Detail", submodule="ProductDetailScreen", name="Video/media playback on PDP",
         kinds=["action"], screen="ProductDetailScreen", component="VideoPlayer",
         collection="VideoRegistry", role="Customer", prefix="PDP", criticality="Med",
         risk="Med", journey="Product"),

    # 07 Reviews
    feat(module="07 Reviews", submodule="AllReviews", name="All reviews list + stats",
         kinds=["screen", "list"], screen="AllReviewsScreen", component="AllReviewsScreen",
         api="/api/products/:productId/reviews", route="reviews.ts",
         controller="reviewService", slice="reviewsApi", endpoint="getProductReviews",
         collection="Review", role="Customer", prefix="REVIEW", criticality="Med",
         risk="Med", journey="J8 Write review"),
    feat(module="07 Reviews", submodule="WriteReview", name="Write/submit review",
         kinds=["screen", "form", "action"], screen="WriteReviewScreen",
         component="WriteReviewScreen", api="/api/products/:productId/reviews",
         route="reviews.ts", controller="reviewService", slice="reviewsApi",
         endpoint="createProductReview", collection="Review", role="Customer",
         prefix="REVIEW", criticality="Med", risk="Med", journey="J8 Write review",
         pre="Has a delivered order for the product"),

    # 09 Cart
    feat(module="09 Cart", submodule="CartScreen", name="View cart",
         kinds=["screen", "list"], screen="CartScreen", component="CartScreen",
         api="/api/cart", slice="cartApi", endpoint="getCart", collection="Cart",
         role="Customer", prefix="CART", criticality="Critical", risk="High",
         journey="J1 Customer order"),
    feat(module="09 Cart", submodule="CartScreen", name="Update cart quantity",
         kinds=["action"], screen="CartScreen", component="CartScreen", api="/api/cart",
         slice="cartApi", endpoint="updateCartItem", collection="Cart",
         offline_queue="offlineQueue", role="Customer", prefix="CART",
         criticality="Critical", risk="High", journey="J1 Customer order"),
    feat(module="09 Cart", submodule="CartScreen", name="Remove cart item",
         kinds=["action"], screen="CartScreen", component="CartScreen", api="/api/cart",
         slice="cartApi", endpoint="removeFromCart", collection="Cart",
         offline_queue="offlineQueue", role="Customer", prefix="CART",
         criticality="High", risk="Med", journey="Cart"),
    feat(module="09 Cart", submodule="CartScreen", name="Cart price/total calculation",
         kinds=["action"], screen="CartScreen", component="CartScreen",
         collection="Cart", role="Customer", prefix="CART", criticality="Critical",
         risk="High", journey="J1 Customer order"),
    feat(module="09 Cart", submodule="CartScreen", name="Offline cart add then sync",
         kinds=["offline"], screen="CartScreen", component="offlineQueue",
         offline_queue="offlineQueue", slice="cartApi", collection="Cart",
         role="Customer", prefix="CART", criticality="High", risk="High",
         journey="J6 Offline cart"),

    # 10 Coupons
    feat(module="10 Coupons", submodule="Apply", name="Apply valid coupon",
         kinds=["action"], screen="CheckoutScreen", component="CheckoutScreen",
         api="/api/coupons/apply", route="coupons.ts", slice="couponsApi",
         endpoint="applyCoupon", collection="Coupon", role="Customer", prefix="COUPON",
         criticality="High", risk="Med", journey="J1 Customer order"),
    feat(module="10 Coupons", submodule="Invalid", name="Invalid/expired/min-cart coupon",
         kinds=["action"], screen="CheckoutScreen", component="CheckoutScreen",
         api="/api/coupons/apply", route="coupons.ts", slice="couponsApi",
         endpoint="applyCoupon", collection="Coupon", role="Customer", prefix="COUPON",
         criticality="High", risk="Med", journey="Coupons"),
    feat(module="10 Coupons", submodule="Remove", name="Remove applied coupon",
         kinds=["action"], screen="CheckoutScreen", component="CheckoutScreen",
         slice="couponsApi", collection="Coupon", role="Customer", prefix="COUPON",
         criticality="Med", risk="Low", journey="Coupons"),

    # 11 Addresses
    feat(module="11 Addresses", submodule="List", name="Address list & default selection",
         kinds=["screen", "list"], screen="AddressesScreen", component="AddressesScreen",
         api="/api/addresses", slice="addressesApi", endpoint="getAddresses",
         collection="User", role="Customer", prefix="ADDR", criticality="High",
         risk="Med", journey="J1 Customer order"),
    feat(module="11 Addresses", submodule="Add", name="Add address",
         kinds=["screen", "form"], screen="AddAddressScreen", component="AddAddressScreen",
         api="/api/addresses", slice="addressesApi", endpoint="addAddress",
         collection="User", role="Customer", prefix="ADDR", criticality="High",
         risk="Med", journey="Addresses"),
    feat(module="11 Addresses", submodule="Validate", name="Pincode serviceability validation",
         kinds=["action"], screen="AddAddressScreen", component="AddAddressScreen",
         api="/api/pincode/:code", route="pincodeRoutes.ts", slice="pincodeApi",
         endpoint="getPincode", collection="Pincode", role="Customer", prefix="ADDR",
         criticality="High", risk="Med", journey="Addresses"),
    feat(module="11 Addresses", submodule="Edit", name="Edit / delete / set default address",
         kinds=["action"], screen="AddressesScreen", component="AddressesScreen",
         api="/api/addresses/:id", slice="addressesApi", endpoint="updateAddress",
         collection="User", role="Customer", prefix="ADDR", criticality="Med",
         risk="Med", journey="Addresses"),

    # 12 Checkout
    feat(module="12 Checkout", submodule="CheckoutScreen", name="Checkout summary & place order",
         kinds=["screen", "form", "action"], screen="CheckoutScreen",
         component="CheckoutScreen", api="/api/orders", route="orders.ts",
         slice="ordersApi", endpoint="createOrder", collection="Order,InventoryReservation",
         role="Customer", prefix="CHECKOUT", criticality="Critical", risk="High",
         journey="J1 Customer order"),
    feat(module="12 Checkout", submodule="CheckoutScreen", name="Delivery fee & tax calculation",
         kinds=["action"], screen="CheckoutScreen", component="CheckoutScreen",
         api="/api/delivery-fee", route="deliveryFee.ts", role="Customer",
         prefix="CHECKOUT", criticality="High", risk="Med", journey="J1 Customer order"),
    feat(module="12 Checkout", submodule="CheckoutScreen", name="Terms acceptance gate",
         kinds=["action"], screen="CheckoutScreen", component="CheckoutScreen",
         role="Customer", prefix="CHECKOUT", criticality="Med", risk="Low",
         journey="Checkout"),

    # 13 Payments
    feat(module="13 Payments", submodule="Razorpay", name="Razorpay payment",
         kinds=["payment"], screen="CheckoutScreen", component="CheckoutScreen",
         api="/api/upi,/api/payments", route="upi.ts", controller="paymentService",
         slice="ordersApi", collection="Payment,Order,ProcessedEvent,OutboxEvent",
         notification="PAYMENT_*", role="Customer", prefix="PAY", criticality="Critical",
         risk="Critical", journey="J1/J2 Payment"),

    # 14 Orders
    feat(module="14 Orders", submodule="List", name="Orders list & history",
         kinds=["screen", "list"], screen="OrdersListScreen", component="OrdersListScreen",
         api="/api/orders", route="orders.ts", slice="ordersApi", endpoint="getOrders",
         collection="Order", role="Customer", prefix="ORDER", criticality="High",
         risk="Med", journey="J1 Customer order"),
    feat(module="14 Orders", submodule="Detail", name="Order detail & statuses",
         kinds=["screen"], screen="OrderDetailScreen", component="OrderDetailScreen",
         api="/api/orders/:id", route="orders.ts", slice="ordersApi",
         endpoint="getOrderById", collection="Order,OrderEvent", socket="order:update",
         role="Customer", prefix="ORDER", criticality="High", risk="Med",
         journey="J1 Customer order"),
    feat(module="14 Orders", submodule="Success", name="Order success screen",
         kinds=["screen"], screen="OrderSuccessScreen", component="OrderSuccessScreen",
         collection="Order", role="Customer", prefix="ORDER", criticality="High",
         risk="Med", journey="J1 Customer order"),
    feat(module="14 Orders", submodule="Cancellation", name="Cancel order & request refund",
         kinds=["action"], screen="OrderDetailScreen", component="OrderDetailScreen",
         api="/api/orders/:id/cancel", route="orders.ts", slice="ordersApi",
         endpoint="cancelOrder", collection="Order,Payment", notification="REFUND_*",
         role="Customer", prefix="ORDER", criticality="Critical", risk="High",
         journey="J4 Cancellation"),
    feat(module="14 Orders", submodule="Invoice", name="Invoice download",
         kinds=["action"], screen="OrderDetailScreen", component="OrderDetailScreen",
         collection="Order,InvoiceCounter", role="Customer", prefix="ORDER",
         criticality="Med", risk="Med", journey="Orders"),

    # 15 Tracking
    feat(module="15 Tracking", submodule="OrderTracking", name="Live order tracking map",
         kinds=["screen", "realtime"], screen="OrderTrackingScreen",
         component="OrderTrackingScreen", api="/api/orders/:id/tracking",
         route="orderTracking.ts", slice="ordersApi", endpoint="getOrderTracking",
         collection="Order,Route", socket="tracking:location", role="Customer",
         prefix="TRACK", criticality="Critical", risk="High", journey="J1 Customer order"),
    feat(module="15 Tracking", submodule="OrderTracking", name="Call rider / contact",
         kinds=["action"], screen="OrderTrackingScreen", component="Linking",
         role="Customer", prefix="TRACK", criticality="Med", risk="Med", journey="Tracking"),

    # 16 Profile
    feat(module="16 Profile", submodule="Account", name="Account view",
         kinds=["screen"], screen="AccountScreen", component="AccountScreen",
         api="/api/profile", slice="profileApi", endpoint="getProfile",
         collection="User", role="Customer", prefix="PROFILE", criticality="Med",
         risk="Low", journey="Profile"),
    feat(module="16 Profile", submodule="Edit", name="Edit profile",
         kinds=["screen", "form"], screen="EditProfileScreen", component="EditProfileScreen",
         api="/api/profile", slice="profileApi", endpoint="updateProfile",
         collection="User", role="Customer", prefix="PROFILE", criticality="Med",
         risk="Med", journey="Profile"),
    feat(module="16 Profile", submodule="ReferEarn", name="Refer & earn",
         kinds=["screen", "action"], screen="ReferEarnScreen", component="ReferEarnScreen",
         api="/api/referral", slice="referralApi", role="Customer", prefix="PROFILE",
         criticality="Low", risk="Low", journey="Sharing"),

    # 17 Settings
    feat(module="17 Settings", submodule="Settings", name="Settings screen",
         kinds=["screen"], screen="SettingsScreen", component="SettingsScreen",
         slice="settingsApi", role="Customer", prefix="SET", criticality="Med",
         risk="Low", journey="Settings"),
    feat(module="17 Settings", submodule="NotificationPrefs", name="Notification preferences",
         kinds=["screen", "form", "action"], screen="NotificationPreferencesScreen",
         component="NotificationPreferencesScreen", api="/api/settings/notifications",
         slice="settingsApi", endpoint="updateNotificationPrefs",
         collection="UserPreference", role="Customer", prefix="SET", criticality="Med",
         risk="Low", journey="Settings"),

    # 18 Support
    feat(module="18 Support", submodule="HelpSupport", name="Submit support request",
         kinds=["screen", "form", "action"], screen="HelpSupportScreen",
         component="HelpSupportScreen", api="/api/support/requests", route="support.ts",
         slice="baseApi", collection="SupportRequest", role="Customer", prefix="SUPPORT",
         criticality="Med", risk="Med", journey="Support"),
    feat(module="18 Support", submodule="Contact", name="Contact links (tel/whatsapp/email/maps)",
         kinds=["action"], screen="ContactScreen", component="Linking", role="Customer",
         prefix="SUPPORT", criticality="Med", risk="Low", journey="Support",
         pre="Admin/support phone 9391795162"),

    # 19 Info / Legal
    feat(module="19 Info", submodule="About", name="About screen",
         kinds=["screen"], screen="AboutScreen", component="AboutScreen", role="Customer",
         prefix="INFO", criticality="Low", risk="Low", journey="Info"),
    feat(module="19 Info", submodule="Privacy", name="Privacy policy screen",
         kinds=["screen"], screen="PrivacyPolicyScreen", component="PrivacyPolicyScreen",
         role="Customer", prefix="INFO", criticality="Low", risk="Low", journey="Info"),
    feat(module="19 Info", submodule="Terms", name="Terms screen",
         kinds=["screen"], screen="TermsScreen", component="TermsScreen", role="Customer",
         prefix="INFO", criticality="Low", risk="Low", journey="Info"),
    feat(module="19 Info", submodule="Cancellation", name="Cancellation policy screen",
         kinds=["screen"], screen="CancellationScreen", component="CancellationScreen",
         role="Customer", prefix="INFO", criticality="Low", risk="Low", journey="Info"),

    # Notifications (in-app)
    feat(module="X3 Notifications", submodule="In-app", name="Notifications inbox",
         kinds=["screen", "list"], screen="NotificationsScreen",
         component="NotificationsScreen", api="/api/notifications",
         slice="notificationsApi", endpoint="getNotifications", collection="Notification",
         role="Customer", prefix="NOTIF", criticality="High", risk="Med",
         journey="J9 Notification deep link"),
    feat(module="X3 Notifications", submodule="Push", name="Push notification per order status",
         kinds=["action"], component="ExpoPushNotificationService",
         collection="DeviceToken,PushReceipt,PushRetry,NotificationAudit",
         notification="ORDER_*", role="Customer", prefix="NOTIF", criticality="High",
         risk="High", journey="J9 Notification deep link"),
    feat(module="X4 Deep Links", submodule="Notification routes", name="Notification tap deep link to tracking/detail",
         kinds=["action"], component="navigationRef", role="Customer", prefix="DEEP",
         criticality="High", risk="Med", journey="J9 Notification deep link"),
])


# =========================================================================== #
# GROUP C — Delivery role
# =========================================================================== #
add([
    feat(module="D1 Delivery Auth", submodule="Login", name="Delivery login",
         kinds=["screen", "form"], screen="DeliveryLoginScreen",
         component="DeliveryLoginScreen", api="/api/delivery/auth/login",
         route="deliveryAuth.ts", slice="deliveryAuthApi", endpoint="deliveryLogin",
         collection="DeliveryBoy,UserSession", role="Delivery", prefix="DLVAUTH",
         criticality="High", risk="Med", journey="Delivery"),
    feat(module="D1 Delivery Auth", submodule="Signup", name="Delivery signup",
         kinds=["screen", "form"], screen="DeliverySignupScreen",
         component="DeliverySignupScreen", api="/api/delivery/auth/signup",
         route="deliveryAuth.ts", slice="deliveryAuthApi", endpoint="deliverySignup",
         collection="DeliveryBoy", role="Delivery", prefix="DLVAUTH", criticality="High",
         risk="Med", journey="J7 Delivery KYC"),
    feat(module="D1 Delivery Auth", submodule="States", name="Pending/suspended rider state gating",
         kinds=["action"], screen="DeliveryLoginScreen", component="DeliveryLoginScreen",
         collection="DeliveryBoy", role="Delivery", prefix="DLVAUTH", criticality="High",
         risk="Med", journey="Delivery"),

    feat(module="D2 KYC", submodule="Document upload", name="KYC document upload (Cloudinary)",
         kinds=["screen", "form", "action", "permission"], perm="storage",
         screen="DeliveryKYCScreen", component="DeliveryKYCScreen", api="/api/delivery/kyc",
         route="deliveryPersonnel.ts", slice="deliveryApi", endpoint="uploadKyc",
         collection="DeliveryBoy,TemporaryUpload", role="Delivery", prefix="KYC",
         criticality="High", risk="Med", journey="J7 Delivery KYC"),
    feat(module="D2 KYC", submodule="Selfie", name="KYC selfie capture",
         kinds=["screen", "action", "permission"], perm="camera",
         screen="DeliverySelfieScreen", component="DeliverySelfieScreen",
         collection="DeliveryBoy", role="Delivery", prefix="KYC", criticality="High",
         risk="Med", journey="J7 Delivery KYC"),
    feat(module="D2 KYC", submodule="Status", name="KYC status & re-upload flow",
         kinds=["screen", "action"], screen="DeliveryKYCScreen", component="DeliveryKYCScreen",
         collection="DeliveryBoy", role="Delivery", prefix="KYC", criticality="High",
         risk="Med", journey="J7 Delivery KYC"),

    feat(module="D3 Delivery Dashboard", submodule="Dashboard", name="Delivery dashboard",
         kinds=["screen"], screen="DeliveryDashboardScreen", component="DeliveryDashboardScreen",
         api="/api/delivery/dashboard", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="getDeliveryDashboard", collection="DeliveryBoy,Order", role="Delivery",
         prefix="DLVDASH", criticality="High", risk="Med", journey="Delivery"),
    feat(module="D3 Delivery Dashboard", submodule="Availability", name="Availability/online toggle",
         kinds=["action"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/availability", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="setAvailability", collection="DeliveryBoy", role="Delivery",
         prefix="DLVDASH", criticality="High", risk="Med", journey="Delivery"),

    feat(module="D4 Delivery Order Flow", submodule="Assignment", name="Order assignment appears",
         kinds=["realtime", "action"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="getAssignedOrders", collection="Order,DeliveryBoy", socket="delivery:assignment",
         role="Delivery", prefix="DLVFLOW", criticality="Critical", risk="Critical",
         journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="Accept", name="Accept / reject / queue order",
         kinds=["action", "offline"], screen="DeliveryHomeTab", component="useActionQueue",
         api="/api/delivery/orders/:id/accept", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="acceptOrder", collection="Order", offline_queue="offlineMutationQueue",
         role="Delivery", prefix="DLVFLOW", criticality="Critical", risk="Critical",
         journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="Pickup", name="Confirm pickup",
         kinds=["action", "offline"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders/:id/pickup", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="pickupOrder", collection="Order,OrderEvent", offline_queue="offlineMutationQueue",
         role="Delivery", prefix="DLVFLOW", criticality="Critical", risk="Critical",
         journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="Navigate", name="Route navigation (maps)",
         kinds=["screen", "action"], screen="DeliveryRouteScreen", component="DeliveryRouteScreen",
         collection="Route", role="Delivery", prefix="DLVFLOW", criticality="High",
         risk="High", journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="Arrival", name="Mark arrived",
         kinds=["action", "offline"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders/:id/arrived", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="markArrived", collection="Order", offline_queue="offlineMutationQueue",
         role="Delivery", prefix="DLVFLOW", criticality="Critical", risk="High",
         journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="OTP", name="Delivery OTP verification",
         kinds=["action", "offline"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders/:id/verify-otp", route="deliveryPersonnel.ts",
         slice="deliveryApi", endpoint="verifyDeliveryOtp", collection="Order",
         offline_queue="offlineMutationQueue", role="Delivery", prefix="DLVFLOW",
         criticality="Critical", risk="Critical", journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="COD", name="COD collection gate before OTP",
         kinds=["action"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders/:id/cod", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="collectCod", collection="CodCollection,Order", role="Delivery",
         prefix="DLVFLOW", criticality="Critical", risk="Critical", journey="J3 COD fulfilment"),
    feat(module="D4 Delivery Order Flow", submodule="Failure", name="Delivery failure / reattempt / escalation",
         kinds=["action", "offline"], screen="DeliveryHomeTab", component="DeliveryHomeTab",
         api="/api/delivery/orders/:id/attempt", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="recordDeliveryAttempt", collection="DeliveryAttempt,Order",
         offline_queue="offlineMutationQueue", role="Delivery", prefix="DLVFLOW",
         criticality="Critical", risk="High", journey="Multi-attempt failure"),
    feat(module="D4 Delivery Order Flow", submodule="Reassignment", name="Reassignment drops old rider's actions",
         kinds=["offline", "realtime"], screen="DeliveryHomeTab", component="useActionQueue",
         collection="Order", offline_queue="offlineMutationQueue", socket="delivery:reassignment",
         role="Delivery", prefix="DLVFLOW", criticality="Critical", risk="High",
         journey="J5 Reassignment"),

    feat(module="D5 Earnings", submodule="Wallet", name="Earnings/wallet & history",
         kinds=["screen", "list"], screen="DeliveryEarningsTab", component="DeliveryEarningsTab",
         api="/api/delivery/earnings", route="deliveryPersonnel.ts", slice="deliveryApi",
         endpoint="getEarnings", collection="RiderWallet,WalletTransaction,DeliveryEarning,SettlementHistory",
         role="Delivery", prefix="EARN", criticality="Critical", risk="High",
         journey="J3 COD fulfilment"),

    feat(module="D6 Background GPS", submodule="Location task", name="Background GPS location streaming",
         kinds=["background"], screen="DeliveryRouteScreen", component="backgroundLocationTask",
         api="/api/location", route="locationRoutes.ts", collection="DeliverySocketEvent",
         socket="tracking:location", background_task="backgroundLocationTask",
         offline_queue="offlineQueue", role="Delivery", prefix="GPS", criticality="High",
         risk="High", journey="Delivery"),

    feat(module="D7 Delivery Offline Queue", submodule="Action queue", name="Offline action queue replay",
         kinds=["offline"], screen="DeliveryHomeTab", component="offlineMutationQueue",
         offline_queue="offlineMutationQueue", slice="deliveryApi", collection="Order",
         role="Delivery", prefix="DLVOFF", criticality="High", risk="High",
         journey="J5 Reassignment"),

    feat(module="D8 Delivery More", submodule="Profile", name="Delivery profile",
         kinds=["screen"], screen="DeliveryProfileScreen", component="DeliveryProfileScreen",
         collection="DeliveryBoy", role="Delivery", prefix="DLVMORE", criticality="Med",
         risk="Low", journey="Delivery"),
    feat(module="D8 Delivery More", submodule="Settings", name="Delivery settings",
         kinds=["screen"], screen="DeliverySettingsScreen", component="DeliverySettingsScreen",
         role="Delivery", prefix="DLVMORE", criticality="Med", risk="Low", journey="Delivery"),
    feat(module="D8 Delivery More", submodule="Emergency", name="Emergency / SOS",
         kinds=["screen", "action"], screen="DeliveryEmergencyScreen",
         component="DeliveryEmergencyScreen", role="Delivery", prefix="DLVMORE",
         criticality="High", risk="Med", journey="Delivery"),
    feat(module="D8 Delivery More", submodule="Help", name="Delivery help center / support",
         kinds=["screen", "form", "action"], screen="DeliveryHelpCenterScreen",
         component="DeliveryHelpCenterScreen", api="/api/support/requests", route="support.ts",
         collection="SupportRequest", role="Delivery", prefix="DLVMORE", criticality="Med",
         risk="Low", journey="Support"),
])

# =========================================================================== #
# GROUP D — Admin role
# =========================================================================== #
add([
    feat(module="A1 Admin Dashboard", submodule="Dashboard", name="Admin dashboard",
         kinds=["screen"], screen="AdminDashboardScreen", component="AdminDashboardScreen",
         api="/api/admin/dashboard", route="admin.ts", slice="adminApi",
         endpoint="getAdminDashboard", role="Admin", prefix="ADMIN", criticality="High",
         risk="Med", journey="Admin"),
    feat(module="A1 Admin Dashboard", submodule="Profile", name="Admin profile",
         kinds=["screen", "form"], screen="AdminProfileScreen", component="AdminProfileScreen",
         api="/api/profile", slice="profileApi", collection="User", role="Admin",
         prefix="ADMIN", criticality="Med", risk="Low", journey="Admin"),

    feat(module="A2 Admin Products", submodule="List", name="Admin products list",
         kinds=["screen", "list"], screen="AdminProductsScreen", component="AdminProductsScreen",
         api="/api/admin/products", route="admin.ts", slice="adminApi",
         endpoint="getAdminProducts", collection="Product", role="Admin", prefix="ADMINPROD",
         criticality="High", risk="Med", journey="Admin"),
    feat(module="A2 Admin Products", submodule="Create", name="Create product",
         kinds=["screen", "form", "action"], screen="AdminCreateProductScreen",
         component="AdminCreateProductScreen", api="/api/admin/products", route="admin.ts",
         slice="adminApi", endpoint="createProduct", collection="Product,ProductVersion",
         role="Admin", prefix="ADMINPROD", criticality="High", risk="Med", journey="Admin"),
    feat(module="A2 Admin Products", submodule="Edit", name="Edit product",
         kinds=["screen", "form", "action"], screen="AdminEditProductScreen",
         component="AdminEditProductScreen", api="/api/admin/products/:id", route="admin.ts",
         slice="adminApi", endpoint="updateProduct", collection="Product,ProductVersion",
         role="Admin", prefix="ADMINPROD", criticality="High", risk="Med", journey="Admin"),
    feat(module="A2 Admin Products", submodule="Version history", name="Product version history & publish",
         kinds=["screen", "list", "action"], screen="AdminProductVersionHistoryScreen",
         component="AdminProductVersionHistoryScreen", api="/api/admin/products/:id/versions",
         route="admin.ts", slice="adminApi", endpoint="getProductVersions",
         collection="ProductVersion", role="Admin", prefix="ADMINPROD", criticality="Med",
         risk="Med", journey="Admin"),
    feat(module="A2 Admin Products", submodule="Inventory", name="Inventory edit reflects in stock",
         kinds=["action"], screen="AdminEditProductScreen", component="AdminEditProductScreen",
         api="/api/admin/products/:id/inventory", route="admin.ts", slice="adminApi",
         endpoint="updateInventory", collection="Product,InventoryAdjustment",
         socket="product:update", role="Admin", prefix="ADMINPROD", criticality="High",
         risk="High", journey="Admin"),

    feat(module="A3 Admin Orders", submodule="List", name="Admin orders list",
         kinds=["screen", "list"], screen="AdminOrdersScreen", component="AdminOrdersScreen",
         api="/api/admin/orders", route="admin.ts", slice="adminApi", endpoint="getAdminOrders",
         collection="Order", role="Admin", prefix="ADMINORD", criticality="High", risk="Med",
         journey="Admin"),
    feat(module="A3 Admin Orders", submodule="Detail", name="Admin order detail & transitions",
         kinds=["screen", "action"], screen="AdminOrderDetailScreen",
         component="AdminOrderDetailScreen", api="/api/admin/orders/:id", route="admin.ts",
         slice="adminApi", endpoint="getAdminOrderById", collection="Order,OrderEvent",
         role="Admin", prefix="ADMINORD", criticality="Critical", risk="High",
         journey="J3 COD fulfilment"),
    feat(module="A3 Admin Orders", submodule="Confirm/Pack/Assign", name="Confirm/pack/assign (double-tap safe)",
         kinds=["action"], screen="AdminOrderDetailScreen", component="AdminOrderDetailScreen",
         api="/api/admin/orders/:id/transition", route="admin.ts", slice="adminApi",
         endpoint="transitionOrder", collection="Order,OrderEvent", role="Admin",
         prefix="ADMINORD", criticality="Critical", risk="High", journey="J3 COD fulfilment"),
    feat(module="A3 Admin Orders", submodule="COD collection", name="COD collection record",
         kinds=["action"], screen="AdminOrderDetailScreen", component="AdminOrderDetailScreen",
         collection="CodCollection,Order", role="Admin", prefix="ADMINORD", criticality="High",
         risk="High", journey="J3 COD fulfilment"),

    feat(module="A4 Admin Delivery", submodule="Delivery boys", name="Delivery partners list",
         kinds=["screen", "list"], screen="AdminDeliveryBoysScreen",
         component="AdminDeliveryBoysScreen", api="/api/admin/delivery-boys", route="admin.ts",
         slice="adminApi", endpoint="getDeliveryBoys", collection="DeliveryBoy", role="Admin",
         prefix="ADMINDLV", criticality="High", risk="Med", journey="Admin"),
    feat(module="A4 Admin Delivery", submodule="KYC review", name="KYC verify/reject (signed URLs)",
         kinds=["action"], screen="AdminDeliveryBoysScreen", component="AdminDeliveryBoysScreen",
         api="/api/admin/kyc/:id", route="admin.ts", slice="adminApi", endpoint="reviewKyc",
         collection="DeliveryBoy", role="Admin", prefix="ADMINDLV", criticality="Critical",
         risk="High", journey="J7 Delivery KYC"),
    feat(module="A4 Admin Delivery", submodule="Assign partner", name="Select & assign delivery partner",
         kinds=["screen", "action"], screen="SelectDeliveryPartnerScreen",
         component="SelectDeliveryPartnerScreen", api="/api/admin/orders/:id/assign",
         route="admin.ts", slice="adminApi", endpoint="assignPartner", collection="Order,DeliveryBoy",
         socket="delivery:assignment", role="Admin", prefix="ADMINDLV", criticality="Critical",
         risk="High", journey="J3 COD fulfilment"),
    feat(module="A4 Admin Delivery", submodule="Routes", name="Routes preview/detail/map/recent",
         kinds=["screen", "list"], screen="AdminRoutesScreen", component="AdminRoutesScreen",
         api="/api/admin/routes", route="adminTracking.ts", slice="adminApi",
         endpoint="getRoutes", collection="Route", role="Admin", prefix="ADMINDLV",
         criticality="High", risk="Med", journey="Admin"),
    feat(module="A4 Admin Delivery", submodule="Clusters", name="Cluster orders",
         kinds=["screen", "list"], screen="ClusterOrdersScreen", component="ClusterOrdersScreen",
         api="/api/admin/clusters", route="adminTracking.ts", slice="adminApi", collection="Order,Route",
         role="Admin", prefix="ADMINDLV", criticality="Med", risk="Med", journey="Admin"),

    feat(module="A5 Admin Users", submodule="Users", name="Admin users management",
         kinds=["screen", "list", "action"], screen="AdminUsersScreen", component="AdminUsersScreen",
         api="/api/admin/users", route="admin.ts", slice="adminApi", endpoint="getUsers",
         collection="User", role="Admin", prefix="ADMINUSR", criticality="Med", risk="Med",
         journey="Admin"),

    feat(module="A6 Admin Finance", submodule="Finance", name="Admin finance & export",
         kinds=["screen", "list", "action"], screen="AdminFinanceScreen",
         component="AdminFinanceScreen", api="/api/admin/finance", route="internalFinanceReports.ts",
         slice="adminApi", endpoint="getFinance", collection="Payment,SettlementHistory",
         role="Admin", prefix="ADMINFIN", criticality="High", risk="High", journey="Admin"),
    feat(module="A6 Admin Finance", submodule="Payments", name="Admin payments console",
         kinds=["screen", "list"], screen="AdminPaymentsScreen", component="AdminPaymentsScreen",
         api="/api/admin/payments", route="internalPaymentsReconciliation.ts", slice="adminApi",
         endpoint="getPayments", collection="Payment", role="Admin", prefix="ADMINFIN",
         criticality="High", risk="High", journey="Admin"),

    feat(module="A7 Admin Analytics", submodule="Analytics", name="Admin analytics",
         kinds=["screen", "list"], screen="AdminAnalyticsScreen", component="AdminAnalyticsScreen",
         api="/api/admin/analytics", route="metricsApi.ts", slice="adminApi", role="Admin",
         prefix="ADMINANL", criticality="Med", risk="Low", journey="Admin"),
    feat(module="A7 Admin Analytics", submodule="Ops", name="Admin ops console",
         kinds=["screen", "list"], screen="AdminOpsScreen", component="AdminOpsScreen",
         api="/api/admin/ops", route="adminOps.ts", slice="adminApi", role="Admin",
         prefix="ADMINANL", criticality="Med", risk="Med", journey="Admin"),

    feat(module="A8 Admin Settings", submodule="Settings", name="Admin settings",
         kinds=["screen", "form"], screen="AdminSettingsScreen", component="AdminSettingsScreen",
         api="/api/admin/settings", route="admin.ts", slice="adminApi", role="Admin",
         prefix="ADMINSET", criticality="Med", risk="Low", journey="Admin"),
])


# =========================================================================== #
# GROUP E — Backend / APIs (one Feature per route surface; api-dims expand it)
# Derived from backend/src/routes/*.ts and backend/src/models/*.ts
# =========================================================================== #
def api_feat(module, name, route, controller, collection, criticality, risk, journey="Backend"):
    return feat(module=module, submodule="Endpoint", name=name, kinds=["api"],
                route=route, controller=controller, collection=collection, api=name,
                role="Backend", platform="Backend", prefix="API",
                criticality=criticality, risk=risk, journey=journey)


add([
    api_feat("06 Backend Auth", "POST /api/auth/login", "deliveryAuth.ts/auth", "authController",
             "User,UserSession", "Critical", "High", "Session"),
    api_feat("06 Backend Auth", "POST /api/auth/signup", "auth", "authController",
             "PendingUser,User", "Critical", "High", "Onboarding"),
    api_feat("06 Backend Auth", "POST /api/auth/verify-otp", "auth", "authController",
             "Otp,User", "Critical", "High", "Onboarding"),
    api_feat("06 Backend Auth", "POST /api/auth/refresh", "auth", "authController",
             "UserSession", "Critical", "High", "Session"),
    api_feat("06 Backend Auth", "POST /api/auth/logout", "auth", "authController",
             "UserSession,UserDeviceToken", "High", "Med", "Session"),
    api_feat("06 Backend Auth", "Delivery auth endpoints", "deliveryAuth.ts", "deliveryAuthController",
             "DeliveryBoy,UserSession", "High", "High", "Delivery"),

    api_feat("07 APIs Cart", "Cart endpoints", "cart.ts", "cartController",
             "Cart,Product", "Critical", "High", "J1 Customer order"),
    api_feat("07 APIs Coupons", "Coupon endpoints", "coupons.ts", "couponController",
             "Coupon,Cart", "High", "Med", "Coupons"),
    api_feat("07 APIs Orders", "Order create/list/detail", "orders.ts", "orderController",
             "Order,InventoryReservation,OrderEvent", "Critical", "High", "J1 Customer order"),
    api_feat("07 APIs Orders", "Order cancel/refund", "orders.ts", "orderController",
             "Order,Payment", "Critical", "High", "J4 Cancellation"),
    api_feat("07 APIs Order Tracking", "Customer order tracking polling", "orderTracking.ts", "trackingController",
             "Order,Route", "Critical", "High", "Tracking"),
    api_feat("07 APIs Reviews", "Product reviews endpoints", "reviews.ts", "reviewService",
             "Review", "Med", "Med", "J8 Write review"),
    api_feat("07 APIs Pincode", "Pincode serviceability", "pincodeRoutes.ts", "pincodeController",
             "Pincode", "High", "Med", "Addresses"),
    api_feat("07 APIs Delivery Fee", "Delivery fee calculation", "deliveryFee.ts", "deliveryFeeService",
             "Order", "High", "Med", "Checkout"),
    api_feat("07 APIs Enhanced Delivery Fee", "Enhanced delivery fee", "enhancedDeliveryFeeRoutes.ts",
             "deliveryFeeService", "Order", "Med", "Med", "Checkout"),
    api_feat("07 APIs Support", "Support requests", "support.ts", "supportController",
             "SupportRequest", "Med", "Med", "Support"),
    api_feat("07 APIs Location", "Rider location ingest", "locationRoutes.ts", "locationController",
             "DeliverySocketEvent", "High", "High", "Delivery"),
    api_feat("07 APIs Delivery Personnel", "Delivery personnel order actions", "deliveryPersonnel.ts",
             "deliveryController", "Order,DeliveryAttempt,CodCollection", "Critical", "Critical",
             "J3 COD fulfilment"),

    api_feat("08 Payments Backend", "UPI / Razorpay order + verify", "upi.ts", "paymentService",
             "Payment,Order,ProcessedEvent", "Critical", "Critical", "J1/J2 Payment"),
    api_feat("08 Payments Backend", "Razorpay webhook handler", "upi.ts", "paymentWebhookService",
             "Payment,Order,ProcessedEvent,OutboxEvent", "Critical", "Critical", "J2 Payment recovery"),
    api_feat("08 Payments Backend", "Internal payment reconciliation", "internalPaymentsReconciliation.ts",
             "reconciliationService", "Payment,Order", "Critical", "High", "Recovery"),
    api_feat("08 Payments Backend", "Internal payment recovery execute", "internalPaymentRecoveryExecute.ts",
             "paymentRecoveryService", "Payment,Order", "Critical", "High", "Recovery"),
    api_feat("08 Payments Backend", "Internal refunds", "internalRefunds.ts", "refundService",
             "Payment,Order", "Critical", "High", "J4 Cancellation"),
    api_feat("08 Payments Backend", "Payment health probe", "internalPaymentHealth.ts", "paymentHealthService",
             "Payment", "High", "Med", "Recovery"),

    api_feat("09 Notifications Backend", "Notification endpoints", "internalNotificationHealth.ts",
             "notificationService", "Notification,NotificationAudit", "High", "High", "Notifications"),
    api_feat("09 Notifications Backend", "Bulk notification job", "admin.ts", "bulkNotificationService",
             "BulkNotificationJob,Notification", "Med", "Med", "Notifications"),
    api_feat("09 Notifications Backend", "Push token register/remove", "deliveryPersonnel.ts", "pushTokenService",
             "DeviceToken,UserDeviceToken,PushReceipt,PushRetry", "High", "High", "Push"),

    api_feat("10 Sockets Backend", "Tracking socket gateway", "internalTracking.ts", "socketGateway",
             "DeliverySocketEvent,Route", "Critical", "High", "Tracking"),
    api_feat("10 Sockets Backend", "Admin tracking escalations", "adminTrackingEscalations.ts",
             "escalationService", "Order,Route", "High", "High", "Tracking"),
    api_feat("10 Sockets Backend", "Admin tracking on-call", "adminTrackingOncall.ts", "oncallService",
             "Route", "Med", "Med", "Tracking"),
    api_feat("10 Sockets Backend", "Admin tracking learning", "adminTrackingLearning.ts", "etaLearningService",
             "Route", "Low", "Low", "Tracking"),

    api_feat("12 Background Jobs", "Outbox dispatcher", "queueAdmin.ts", "outboxDispatcher",
             "OutboxEvent,ProcessedEvent", "Critical", "High", "Recovery"),
    api_feat("12 Background Jobs", "Queue metrics & admin", "queueMetrics.ts", "queueService",
             "OutboxEvent", "Med", "Med", "Recovery"),
    api_feat("12 Background Jobs", "Inventory reservation sweeper", "orders.ts", "inventorySweeper",
             "InventoryReservation,Product", "High", "High", "Recovery"),
    api_feat("12 Background Jobs", "Pending-deletion processor", "admin.ts", "deletionService",
             "PendingDeletion,User", "Med", "Med", "Recovery"),

    api_feat("13 Security Backend", "Feature flags API authz", "featureFlagsApi.ts", "featureFlagService",
             "Experiment", "High", "Med", "Security"),
    api_feat("13 Security Backend", "Experiment routes authz", "experimentRoutes.ts", "experimentService",
             "Experiment", "Med", "Med", "Security"),
    api_feat("13 Security Backend", "Metrics API authz", "metricsApi.ts", "metricsService",
             "—", "Med", "Med", "Security"),
    api_feat("13 Security Backend", "Admin route guards", "admin.ts", "adminController",
             "User,AuditLog", "Critical", "High", "Security"),
    api_feat("13 Security Backend", "Debug DB test endpoint disabled in prod", "debugDbTest.ts", "debugController",
             "—", "High", "Med", "Security"),

    api_feat("15 Analytics Backend", "Voice metrics log", "voiceMetricsLog.ts", "voiceMetricsService",
             "VoiceMetrics", "Low", "Low", "Voice search"),
    api_feat("15 Analytics Backend", "Voice correction routes", "voiceCorrectionRoutes.ts", "voiceCorrectionService",
             "VoiceCorrection", "Low", "Low", "Voice search"),
    api_feat("15 Analytics Backend", "Semantic search routes", "semanticSearchRoutes.ts", "semanticSearchService",
             "Product,ProductClick", "Med", "Med", "Search"),
    api_feat("15 Analytics Backend", "Personalized search routes", "personalizedSearchRoutes.ts",
             "personalizedSearchService", "UserCategoryPreference,ProductClick", "Med", "Med", "Search"),
    api_feat("15 Analytics Backend", "Product version control", "admin.ts", "productVersionService",
             "ProductVersion,VideoRegistry", "Med", "Med", "Admin"),
])


# --------------------------------------------------------------------------- #
# Generation engine: expand features x dimensions -> atomic test rows
# --------------------------------------------------------------------------- #
def _fmt(text: str, f: Feature) -> str:
    return (text
            .replace("{feature}", f.name)
            .replace("{screen}", f.screen or f.name)
            .replace("{api}", f.api or f.name)
            .replace("{route}", f.route or f.api or f.name)
            .replace("{perm}", f.perm or "the"))


def _platform_flags(f: Feature):
    p = f.platform.lower()
    android = "Yes" if "android" in p else ("Yes" if f.role in ("Customer", "Delivery", "Admin") else "—")
    ios = "Yes" if "ios" in p else ("Yes" if f.role in ("Customer", "Delivery", "Admin") else "—")
    web = "Yes" if "web" in p else ("Spot-check" if f.role == "Admin" else "—")
    backend = "Yes" if (f.role == "Backend" or f.api or f.route) else "—"
    admin = "Yes" if f.role == "Admin" else "—"
    delivery = "Yes" if f.role == "Delivery" else "—"
    if f.role == "Backend":
        android = ios = "—"
    return android, ios, web, backend, admin, delivery


# Per-prefix monotonic counters -> unique, stable Test Numbers
_counters: Dict[str, int] = {}


def _next_id(prefix: str) -> str:
    _counters[prefix] = _counters.get(prefix, 0) + 1
    return f"{prefix}-{_counters[prefix]:06d}"


def build_rows() -> List[dict]:
    rows: List[dict] = []
    for f in TAXONOMY:
        seen_suffix = set()
        for kind in f.kinds:
            for dim in KIND_DIMS.get(kind, []):
                if dim.suffix in seen_suffix:
                    continue
                seen_suffix.add(dim.suffix)

                android, ios, web, backend, admin, delivery = _platform_flags(f)
                row = {c: "" for c in COLUMNS}
                row["Test Number"] = _next_id(f.prefix)
                row["Parent Module"] = f.module
                row["Sub Module"] = f.submodule
                row["Feature"] = f.name
                row["Sub Feature"] = _fmt(dim.title, f)
                row["Business Journey"] = f.journey
                row["Screen Name"] = f.screen
                row["Component"] = f.component
                row["API"] = f.api
                row["Backend Controller"] = f.controller
                row["Backend Route"] = f.route
                row["Database Collection"] = f.collection
                row["Redux Slice"] = f.slice
                row["RTK Query Endpoint"] = f.endpoint
                row["Socket Event"] = f.socket
                row["Notification Event"] = f.notification
                row["Offline Queue"] = f.offline_queue
                row["Background Task"] = f.background_task
                row["Dependencies"] = f.deps
                row["Preconditions"] = f.pre
                row["Test Priority"] = dim.priority
                row["Business Criticality"] = f.criticality
                row["Risk"] = f.risk
                row["Severity if Failed"] = dim.severity
                row["Manual/Automation"] = "Manual"
                row["Estimated Minutes"] = 5 if dim.priority in ("P0", "P1") else 4
                row["Platform"] = f.platform
                row["Android"], row["iOS"], row["Web"] = android, ios, web
                row["Backend"], row["Admin"], row["Delivery"] = backend, admin, delivery
                row["Build Number"] = ""
                row["Environment"] = "Staging"
                row["Test Title"] = f"{f.name} — {_fmt(dim.title, f)}"
                row["Objective"] = _fmt(dim.objective, f)
                row["Detailed Steps"] = _fmt(dim.steps, f)
                row["Expected Result"] = _fmt(dim.expected, f)
                row["Status"] = "Not Executed"
                row["Release Blocker"] = "Yes" if dim.priority == "P0" or (
                    dim.priority == "P1" and f.criticality == "Critical") else "No"
                row["Production Blocker"] = "Yes" if dim.priority == "P0" else "No"
                # carry the thematic domains for sheet routing
                row["_domains"] = dim.domains
                row["_role"] = f.role
                rows.append(row)
    return rows


# --------------------------------------------------------------------------- #
# Styling helpers
# --------------------------------------------------------------------------- #
HEADER_FILL = PatternFill("solid", fgColor="1F4E78")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=10)
TITLE_FONT = Font(bold=True, size=16, color="1F4E78")
SUB_FONT = Font(italic=True, size=10, color="555555")
THIN = Side(style="thin", color="D9D9D9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(vertical="top", wrap_text=True)

STATUS_CHOICES = '"Not Executed,Pass,Fail,Blocked,Skipped"'
SEVERITY_CHOICES = '"Blocker,Critical,Major,Minor,Trivial"'
YESNO = '"Yes,No"'

# focused column subset for filtered domain sheets
FOCUS_COLS = [
    "Test Number", "Parent Module", "Sub Module", "Feature", "Sub Feature",
    "Business Journey", "Screen Name", "API", "Backend Route", "Test Priority",
    "Business Criticality", "Risk", "Severity if Failed", "Test Title",
    "Objective", "Detailed Steps", "Expected Result", "Status", "Bug ID",
    "Release Blocker", "Production Blocker",
]


def _style_header(ws, headers, row=1):
    for c, name in enumerate(headers, start=1):
        cell = ws.cell(row=row, column=c, value=name)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        cell.border = BORDER
    ws.freeze_panes = ws.cell(row=row + 1, column=2)


def _auto_width(ws, headers, sample_rows, cap=60):
    for c, name in enumerate(headers, start=1):
        width = len(str(name)) + 2
        for r in sample_rows[:200]:
            v = r.get(name, "")
            if v:
                width = max(width, min(len(str(v)) + 2, cap))
        ws.column_dimensions[get_column_letter(c)].width = min(width, cap)


def write_master_sheet(ws, rows):
    _style_header(ws, COLUMNS)
    status_idx = COL_INDEX["Status"] + 1
    status_letter = get_column_letter(status_idx)
    flag_map = {  # flag column -> status value it counts
        "Pass": "Pass", "Fail": "Fail", "Blocked": "Blocked",
        "Skipped": "Skipped", "Not Executed": "Not Executed",
    }
    for i, row in enumerate(rows, start=2):
        for c, name in enumerate(COLUMNS, start=1):
            if name in flag_map:
                # live count formula off the Status cell
                cell = ws.cell(row=i, column=c,
                               value=f'=IF(${status_letter}{i}="{flag_map[name]}",1,0)')
            else:
                cell = ws.cell(row=i, column=c, value=row.get(name, ""))
            cell.alignment = WRAP
            cell.border = BORDER
    # data validations
    dv_status = DataValidation(type="list", formula1=STATUS_CHOICES, allow_blank=True)
    dv_sev = DataValidation(type="list", formula1=SEVERITY_CHOICES, allow_blank=True)
    dv_yn = DataValidation(type="list", formula1=YESNO, allow_blank=True)
    ws.add_data_validation(dv_status)
    ws.add_data_validation(dv_sev)
    ws.add_data_validation(dv_yn)
    last = len(rows) + 1
    dv_status.add(f"{status_letter}2:{status_letter}{last}")
    sev_letter = get_column_letter(COL_INDEX["Bug Severity"] + 1)
    dv_sev.add(f"{sev_letter}2:{sev_letter}{last}")
    for col in ("Release Blocker", "Production Blocker", "Sign Off"):
        L = get_column_letter(COL_INDEX[col] + 1)
        dv_yn.add(f"{L}2:{L}{last}")
    # conditional formatting on Status
    rng = f"{status_letter}2:{status_letter}{last}"
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Pass"'],
                                  fill=PatternFill("solid", fgColor="C6EFCE")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Fail"'],
                                  fill=PatternFill("solid", fgColor="FFC7CE")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Blocked"'],
                                  fill=PatternFill("solid", fgColor="FFEB9C")))
    _auto_width(ws, COLUMNS, rows)
    ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}{last}"


def write_focus_sheet(ws, rows):
    _style_header(ws, FOCUS_COLS)
    status_letter = get_column_letter(FOCUS_COLS.index("Status") + 1)
    for i, row in enumerate(rows, start=2):
        for c, name in enumerate(FOCUS_COLS, start=1):
            cell = ws.cell(row=i, column=c, value=row.get(name, ""))
            cell.alignment = WRAP
            cell.border = BORDER
    last = len(rows) + 1
    if last >= 2:
        rng = f"{status_letter}2:{status_letter}{last}"
        ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Pass"'],
                                      fill=PatternFill("solid", fgColor="C6EFCE")))
        ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"Fail"'],
                                      fill=PatternFill("solid", fgColor="FFC7CE")))
        ws.auto_filter.ref = f"A1:{get_column_letter(len(FOCUS_COLS))}{last}"
    _auto_width(ws, FOCUS_COLS, rows)


# --------------------------------------------------------------------------- #
# Overview / Dashboard / Bug Tracker / Metrics
# --------------------------------------------------------------------------- #
def write_overview(ws, total, by_role, by_module, by_priority, workbook_label, master_sheet):
    ws.column_dimensions["A"].width = 42
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 18
    ws.column_dimensions["D"].width = 18
    ws["A1"] = "Vyapara Setu — Master Manual QA Workbook"
    ws["A1"].font = TITLE_FONT
    ws["A2"] = (f"Generated {GENERATED_AT}  ·  {workbook_label}  ·  "
                f"Atomic manual tests: one expectation = one row")
    ws["A2"].font = SUB_FONT
    r = 4
    ws.cell(row=r, column=1, value="Section").font = HEADER_FONT
    ws.cell(row=r, column=1).fill = HEADER_FILL
    ws.cell(row=r, column=2, value="Count").font = HEADER_FONT
    ws.cell(row=r, column=2).fill = HEADER_FILL
    r += 1
    ws.cell(row=r, column=1, value="TOTAL ATOMIC TESTS (this workbook)")
    ws.cell(row=r, column=2, value=total)
    ws.cell(row=r, column=1).font = Font(bold=True)
    ws.cell(row=r, column=2).font = Font(bold=True)
    r += 2

    def block(title, mapping):
        nonlocal r
        ws.cell(row=r, column=1, value=title).font = Font(bold=True, color="1F4E78")
        r += 1
        for k, v in sorted(mapping.items()):
            ws.cell(row=r, column=1, value=k)
            ws.cell(row=r, column=2, value=v)
            r += 1
        r += 1

    block("By role / area", by_role)
    block("By test priority", by_priority)
    block("By module", by_module)

    # Sheet index
    ws.cell(row=4, column=4, value="Sheets in this workbook").font = Font(bold=True, color="1F4E78")
    sheets = ["01_Project_Overview", master_sheet, "03_Customer", "04_Delivery",
              "05_Admin", "06_Backend", "07_APIs", "08_Payments", "09_Notifications",
              "10_Sockets", "11_Offline", "12_Background_Tasks", "13_Security",
              "14_Permissions", "15_Analytics", "16_Performance", "17_Deep_Links",
              "19_Recovery", "20_Regression", "21_Edge_Cases", "22_Exploratory",
              "23_Bug_Tracker", "24_Release_Dashboard", "25_Test_Metrics"]
    rr = 5
    for s in sheets:
        ws.cell(row=rr, column=4, value=s)
        rr += 1

    ws.cell(row=rr + 1, column=4,
            value="Legend: Status drives Pass/Fail/Blocked/Skipped flag columns and the dashboard.").font = SUB_FONT


DASH_PRIORITIES = ["P0", "P1", "P2", "P3"]


def write_dashboard(ws, master_sheet, total):
    ws.column_dimensions["A"].width = 34
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 18
    ws["A1"] = "Release Readiness Dashboard"
    ws["A1"].font = TITLE_FONT
    ws["A2"] = "Live formulas over the master execution sheet. Update Status to drive these."
    ws["A2"].font = SUB_FONT

    m = f"'{master_sheet}'"
    status_col = get_column_letter(COL_INDEX["Status"] + 1)
    pass_col = get_column_letter(COL_INDEX["Pass"] + 1)
    fail_col = get_column_letter(COL_INDEX["Fail"] + 1)
    blk_col = get_column_letter(COL_INDEX["Blocked"] + 1)
    skp_col = get_column_letter(COL_INDEX["Skipped"] + 1)
    pri_col = get_column_letter(COL_INDEX["Test Priority"] + 1)
    sev_col = get_column_letter(COL_INDEX["Bug Severity"] + 1)
    prodblk_col = get_column_letter(COL_INDEX["Production Blocker"] + 1)
    rng = lambda c: f"{m}!{c}2:{c}{total + 1}"

    metrics = [
        ("Total tests", f"={total}"),
        ("Executed", f"=SUM({rng(pass_col)})+SUM({rng(fail_col)})+SUM({rng(blk_col)})+SUM({rng(skp_col)})"),
        ("Passed", f"=SUM({rng(pass_col)})"),
        ("Failed", f"=SUM({rng(fail_col)})"),
        ("Blocked", f"=SUM({rng(blk_col)})"),
        ("Skipped", f"=SUM({rng(skp_col)})"),
        ("Not Executed", f'=COUNTIF({rng(status_col)},"Not Executed")'),
    ]
    r = 4
    ws.cell(row=r, column=1, value="Metric").font = HEADER_FONT
    ws.cell(row=r, column=1).fill = HEADER_FILL
    ws.cell(row=r, column=2, value="Value").font = HEADER_FONT
    ws.cell(row=r, column=2).fill = HEADER_FILL
    r += 1
    first_metric_row = r
    for label, formula in metrics:
        ws.cell(row=r, column=1, value=label).font = Font(bold=True)
        ws.cell(row=r, column=2, value=formula)
        r += 1
    executed_row = first_metric_row + 1
    passed_row = first_metric_row + 2

    r += 1
    ws.cell(row=r, column=1, value="Completion %").font = Font(bold=True)
    ws.cell(row=r, column=2, value=f"=ROUND(B{executed_row}/{total}*100,1)")
    r += 1
    ws.cell(row=r, column=1, value="Pass rate % (of executed)").font = Font(bold=True)
    ws.cell(row=r, column=2, value=f'=IF(B{executed_row}=0,0,ROUND(B{passed_row}/B{executed_row}*100,1))')
    r += 1
    ws.cell(row=r, column=1, value="Production-blocker FAILs").font = Font(bold=True)
    pb_fail = (f'=SUMPRODUCT(({rng(prodblk_col)}="Yes")*({rng(status_col)}="Fail"))')
    ws.cell(row=r, column=2, value=pb_fail)
    pbfail_row = r
    r += 1
    ws.cell(row=r, column=1, value="Production Readiness %").font = Font(bold=True)
    ws.cell(row=r, column=2, value=f"=ROUND(B{passed_row}/{total}*100,1)")
    r += 1
    ws.cell(row=r, column=1, value="RELEASE STATUS").font = Font(bold=True, size=12)
    status_cell = ws.cell(
        row=r, column=2,
        value=(f'=IF(B{pbfail_row}>0,"NO-GO (prod blocker failed)",'
               f'IF(B{executed_row}<{total},"IN PROGRESS",'
               f'IF(B{passed_row}={total},"GO","NO-GO (failures open)")))'))
    status_cell.font = Font(bold=True, size=12)

    # priority + severity breakdown
    pr = 4
    ws.cell(row=pr, column=4, value="By Priority").font = HEADER_FONT
    ws.cell(row=pr, column=4).fill = HEADER_FILL
    ws.cell(row=pr, column=5, value="Total").font = HEADER_FONT
    ws.cell(row=pr, column=5).fill = HEADER_FILL
    ws.cell(row=pr, column=6, value="Passed").font = HEADER_FONT
    ws.cell(row=pr, column=6).fill = HEADER_FILL
    ws.cell(row=pr, column=7, value="Failed").font = HEADER_FONT
    ws.cell(row=pr, column=7).fill = HEADER_FILL
    pr += 1
    for p in DASH_PRIORITIES:
        ws.cell(row=pr, column=4, value=p)
        ws.cell(row=pr, column=5, value=f'=COUNTIF({rng(pri_col)},"{p}")')
        ws.cell(row=pr, column=6,
                value=f'=SUMPRODUCT(({rng(pri_col)}="{p}")*({rng(status_col)}="Pass"))')
        ws.cell(row=pr, column=7,
                value=f'=SUMPRODUCT(({rng(pri_col)}="{p}")*({rng(status_col)}="Fail"))')
        pr += 1

    ws.column_dimensions["D"].width = 16
    for col in ("E", "F", "G"):
        ws.column_dimensions[col].width = 12

    # open-bug severity heat
    pr += 1
    ws.cell(row=pr, column=4, value="Open Bug Severity").font = HEADER_FONT
    ws.cell(row=pr, column=4).fill = HEADER_FILL
    ws.cell(row=pr, column=5, value="Count").font = HEADER_FONT
    ws.cell(row=pr, column=5).fill = HEADER_FILL
    pr += 1
    for sev in ("Blocker", "Critical", "Major", "Minor", "Trivial"):
        ws.cell(row=pr, column=4, value=sev)
        ws.cell(row=pr, column=5, value=f'=COUNTIF({rng(sev_col)},"{sev}")')
        pr += 1


BUG_COLS = ["Bug ID", "Linked Test Number", "Title", "Severity", "Priority", "Module",
            "Environment", "Steps to Reproduce", "Expected", "Actual", "Logs",
            "Screenshots", "Video", "Developer", "Status", "Retest", "Root Cause",
            "Fix Version", "Release Version", "Opened Date", "Closed Date"]


def write_bug_tracker(ws):
    _style_header(ws, BUG_COLS)
    dv_sev = DataValidation(type="list", formula1=SEVERITY_CHOICES, allow_blank=True)
    dv_stat = DataValidation(type="list",
                             formula1='"Open,In Progress,Fixed,Retest,Closed,Reopened,Wont Fix"',
                             allow_blank=True)
    ws.add_data_validation(dv_sev)
    ws.add_data_validation(dv_stat)
    dv_sev.add("D2:D2000")
    dv_stat.add("O2:O2000")
    widths = [12, 18, 36, 12, 10, 22, 14, 44, 30, 30, 14, 14, 12, 16, 12, 10, 30, 12, 14, 14, 14]
    for c, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(c)].width = w


def write_metrics(ws, by_module, by_role, total):
    ws.column_dimensions["A"].width = 36
    ws.column_dimensions["B"].width = 14
    ws.column_dimensions["C"].width = 14
    ws.column_dimensions["D"].width = 14
    ws["A1"] = "Test Metrics — per module coverage tracker"
    ws["A1"].font = TITLE_FONT
    headers = ["Module", "Planned Tests", "Executed", "Passed", "Failed",
               "Completion %", "Status"]
    _style_header(ws, headers, row=3)
    r = 4
    for mod, cnt in sorted(by_module.items()):
        ws.cell(row=r, column=1, value=mod)
        ws.cell(row=r, column=2, value=cnt)
        for c in range(3, 6):
            ws.cell(row=r, column=c, value=0)
        ws.cell(row=r, column=6, value=f"=IF(B{r}=0,0,ROUND(C{r}/B{r}*100,1))")
        ws.cell(row=r, column=7, value="NOT STARTED")
        r += 1
    ws.cell(row=r, column=1, value="TOTAL").font = Font(bold=True)
    ws.cell(row=r, column=2, value=f"=SUM(B4:B{r-1})").font = Font(bold=True)


# --------------------------------------------------------------------------- #
# Workbook assembly
# --------------------------------------------------------------------------- #
DOMAIN_SHEETS = [
    ("07_APIs", "APIs"), ("08_Payments", "Payments"), ("09_Notifications", "Notifications"),
    ("10_Sockets", "Sockets"), ("11_Offline", "Offline"), ("12_Background_Tasks", "Background Tasks"),
    ("13_Security", "Security"), ("14_Permissions", "Permissions"), ("15_Analytics", "Analytics"),
    ("16_Performance", "Performance"), ("17_Deep_Links", "Deep Links"), ("19_Recovery", "Recovery"),
    ("20_Regression", "Regression"), ("21_Edge_Cases", "Edge Cases"),
]


def assemble_workbook(rows, workbook_label, master_sheet_name="02_Test_Execution"):
    wb = Workbook()
    ws_over = wb.active
    ws_over.title = "01_Project_Overview"

    # aggregates
    by_role: Dict[str, int] = {}
    by_module: Dict[str, int] = {}
    by_priority: Dict[str, int] = {}
    for row in rows:
        by_role[row["_role"]] = by_role.get(row["_role"], 0) + 1
        by_module[row["Parent Module"]] = by_module.get(row["Parent Module"], 0) + 1
        by_priority[row["Test Priority"]] = by_priority.get(row["Test Priority"], 0) + 1

    # master
    ws_master = wb.create_sheet(master_sheet_name)
    write_master_sheet(ws_master, rows)

    # role sheets
    role_map = [("03_Customer", "Customer"), ("04_Delivery", "Delivery"),
                ("05_Admin", "Admin"), ("06_Backend", "Backend")]
    for sheet_name, role in role_map:
        subset = [r for r in rows if r["_role"] == role
                  or (role == "Customer" and r["_role"] == "Guest")]
        ws = wb.create_sheet(sheet_name)
        write_focus_sheet(ws, subset)

    # thematic domain sheets
    for sheet_name, domain in DOMAIN_SHEETS:
        subset = [r for r in rows if domain in (r.get("_domains") or ())]
        ws = wb.create_sheet(sheet_name)
        write_focus_sheet(ws, subset)

    # exploratory sheet (charters, not atomic)
    ws_exp = wb.create_sheet("22_Exploratory")
    _style_header(ws_exp, ["Charter ID", "Area", "Mission", "Time-box", "Notes", "Status"])
    charters = [
        ("EXP-001", "Payments", "Explore every payment cancel/abandon/timing race for double-charge", "60m"),
        ("EXP-002", "Tracking", "Stress socket connect/disconnect/reconnect & polling interplay", "45m"),
        ("EXP-003", "Offline", "Chaos toggle connectivity during cart/checkout/delivery actions", "60m"),
        ("EXP-004", "Delivery", "Multi-device same rider; reassignment races; queue drops", "60m"),
        ("EXP-005", "Auth", "Session expiry, refresh storms, logout during in-flight requests", "45m"),
        ("EXP-006", "Admin", "Concurrent order transitions / double-tap / stale list actions", "45m"),
        ("EXP-007", "Lifecycle", "Background/kill/restore across every long-running flow", "45m"),
        ("EXP-008", "Deep Links", "Every notification payload from cold/warm/locked states", "45m"),
    ]
    for i, (cid, area, mission, tb) in enumerate(charters, start=2):
        ws_exp.cell(row=i, column=1, value=cid)
        ws_exp.cell(row=i, column=2, value=area)
        ws_exp.cell(row=i, column=3, value=mission).alignment = WRAP
        ws_exp.cell(row=i, column=4, value=tb)
        ws_exp.cell(row=i, column=6, value="NOT STARTED")
    for c, w in zip("ABCDEF", [12, 16, 70, 10, 40, 14]):
        ws_exp.column_dimensions[c].width = w

    # bug tracker, dashboard, metrics
    write_bug_tracker(wb.create_sheet("23_Bug_Tracker"))
    write_dashboard(wb.create_sheet("24_Release_Dashboard"), master_sheet_name, len(rows))
    write_metrics(wb.create_sheet("25_Test_Metrics"), by_module, by_role, len(rows))

    # overview last (needs aggregates)
    write_overview(ws_over, len(rows), by_role, by_module, by_priority,
                   workbook_label, master_sheet_name)

    return wb


def main():
    rows = build_rows()
    total = len(rows)
    print(f"Generated {total} atomic test rows across {len(TAXONOMY)} features.")

    # split if needed
    if total <= MAX_ROWS_PER_SHEET:
        wb = assemble_workbook(rows, f"Single workbook · {total} tests")
        path = os.path.join(OUT_DIR, f"{WORKBOOK_BASENAME}.xlsx")
        wb.save(path)
        print(f"Saved {path}")
        return [path]

    paths = []
    chunks = [rows[i:i + MAX_ROWS_PER_SHEET] for i in range(0, total, MAX_ROWS_PER_SHEET)]
    for idx, chunk in enumerate(chunks, start=1):
        label = (f"Part {idx} of {len(chunks)} · tests "
                 f"{chunk[0]['Test Number']}..{chunk[-1]['Test Number']}")
        wb = assemble_workbook(chunk, label)
        path = os.path.join(OUT_DIR, f"{WORKBOOK_BASENAME}_Part{idx:02d}.xlsx")
        wb.save(path)
        paths.append(path)
        print(f"Saved {path} ({len(chunk)} rows)")
    return paths


if __name__ == "__main__":
    main()
