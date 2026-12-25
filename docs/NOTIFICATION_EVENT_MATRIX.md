# DailyDoodh — Notification Event Matrix (Phase 9.7.1 / 9.7.1A / 9.7.2 / 9.7.3)

- **Status**: Updated for Phase 9.7.3 Business Event Notification Integration (core business events wired through durable `NotificationEventOutbox`, still gated behind `ENABLE_IN_APP_NOTIFICATIONS=false`). Push/FCM, scheduled reminders, SMS/email verification, and delivery location remain deferred.
- **Idempotency**: Every event generates a deterministic `dedupeKey` per recipient so retries, duplicate webhooks, and double-clicks never create duplicate inbox items or push alerts.
- **Channel Legend**: `In-App` = MongoDB `Notification` inbox; `Push` = Android FCM (only when `ENABLE_PUSH_NOTIFICATIONS=true`, recipient opted in, and active non-revoked device exists; `SUPER_ADMIN` is **Web In-App Only**).
- **Privacy Rule**: Zero passwords, OTPs, verification tokens, exact GPS coordinates, full street addresses, mobile numbers, emails, JWTs, or UPI/bank details in notification params or push text.

---

## 1. Platform Admin (`SUPER_ADMIN`) — Web In-App Only

| Event Key | Trigger Source | Category | Priority | Channels | Safe Deep Link | Dedupe Key Pattern | Quiet Hours Respect |
|---|---|---|---|---|---|---|---|
| `ADMIN_SHOP_REGISTERED` *(Phase 9.7.3)* | `adminController.createShop` | `SYSTEM` | `NORMAL` | In-App | `/admin/shops/:shopId` | `admin:shop_reg:{shopId}:{adminId}` | Yes |
| `ADMIN_SAAS_PAYMENT_SUBMITTED` *(Phase 9.7.3)* | `submitShopSubscriptionPayment` | `SUBSCRIPTION` | `HIGH` | In-App | `/admin/subscription-payments` | `admin:saas_pay_sub:{paymentId}:{adminId}` | No (in-app) |
| `ADMIN_STORAGE_THRESHOLD_WARNING` | Scheduled storage check ≥ 80% quota | `SYSTEM` | `HIGH` | In-App | `/admin/settings` | `admin:storage:{threshold}:{YYYY-MM-DD}:{adminId}` | No (in-app) |
| `ADMIN_SHOP_TRIAL_EXPIRING_SUMMARY` | Scheduled daily reminder (shops expiring in ≤ 3 days) | `SUBSCRIPTION` | `NORMAL` | In-App | `/admin/subscriptions` | `admin:trial_sum:{YYYY-MM-DD}:{adminId}` | Yes |

---

## 2. Shop Owner (`SHOP_OWNER`)

| Event Key | Trigger Source | Category | Priority | Channels | Safe Deep Link | Dedupe Key Pattern | Quiet Hours Respect |
|---|---|---|---|---|---|---|---|
| `OWNER_CUSTOMER_REQUEST_SUBMITTED` *(Phase 9.7.3)* | `submitCustomerMilkRequest` (manual review or auto-apply rollback to `PENDING`) | `REQUEST` | `HIGH` | In-App | `/shop/customers/:customerId` | `req_sub:{requestId}:owner:{userId}` | Respect (except urgent same-shift) |
| `OWNER_CUSTOMER_REQUEST_AUTO_APPROVED` | Auto-approval policy applies a request before cutoff (future) | `REQUEST` | `LOW` | In-App | `/shop/customers/:customerId` | `req_auto:{requestId}:owner:{userId}` | Yes |
| `OWNER_CUSTOMER_REQUEST_CANCELLED` | Customer cancels pending request (future) | `REQUEST` | `LOW` | In-App | `/shop/customers/:customerId` | `req_cancel:{requestId}:owner:{userId}` | Yes |
| `OWNER_DELIVERY_SHIFT_COMPLETED` | All assigned items for shift reach terminal status (future) | `DELIVERY` | `NORMAL` | In-App | `/shop/deliveries` | `shift_done:{shopId}:{dateIst}:{shift}:{userId}` | Yes |
| `OWNER_DELIVERY_EXCEPTION_RECORDED` | Employee marks item `NOT_DELIVERED` / `CANCELLED` (future) | `DELIVERY` | `NORMAL` | In-App | `/shop/deliveries` | `del_exc:{deliveryItemId}:{eventType}:{userId}` | Yes |
| `OWNER_EMPLOYEE_PAYMENT_COLLECTED` | Employee records customer payment (future) | `PAYMENT` | `HIGH` | In-App | `/shop/payments/:paymentId` | `emp_pay:{paymentId}:owner:{userId}` | Yes |
| `OWNER_INVOICE_BULK_JOB_FINISHED` | `BulkBillingJob` reaches `COMPLETED` / `PARTIAL` / `FAILED` (future) | `BILLING` | `NORMAL` | In-App | `/shop/billing` | `bulk_bill:{jobId}:owner:{userId}` | Yes |
| `OWNER_REQUEST_CUTOFF_SUMMARY` | Scheduled reminder before shift cutoff (future) | `REQUEST` | `HIGH` | In-App | `/shop/customers` | `cutoff_sum:{shopId}:{dateIst}:{shift}:{userId}` | Respect |
| `OWNER_SAAS_PAYMENT_VERIFIED` *(Phase 9.7.3)* | `verifySaasSubscriptionPayment` (`VERIFIED`) | `SUBSCRIPTION` | `HIGH` | In-App | `/shop/subscription` | `saas_ver:{paymentId}:owner:{userId}` | No |
| `OWNER_SAAS_PAYMENT_REJECTED` *(Phase 9.7.3)* | `verifySaasSubscriptionPayment` (`REJECTED`) | `SUBSCRIPTION` | `HIGH` | In-App | `/shop/subscription` | `saas_rej:{paymentId}:owner:{userId}` | No |
| `OWNER_TRIAL_OR_PLAN_EXPIRING` | Scheduled reminder (future) | `SUBSCRIPTION` | `HIGH` | In-App | `/shop/subscription` | `plan_exp:{shopId}:{bucket}:{expiryDate}:{userId}` | Yes |
| `OWNER_ACCOUNT_SECURITY_ALERT` | Password changed / owner access reset (future) | `SECURITY` | `HIGH` | In-App | `/shop/settings` | `sec_pw:{userId}:{tokenVersion}` | No |
| *(Not supported)* Employee leave request | DailyDoodh has no employee-submitted leave request workflow (owner-managed only) | — | — | — | — | — | — |

---

## 3. Delivery Employee (`DELIVERY_EMPLOYEE`)

| Event Key | Trigger Source | Category | Priority | Channels | Safe Deep Link | Dedupe Key Pattern | Quiet Hours Respect |
|---|---|---|---|---|---|---|---|
| `EMP_CUSTOMER_ASSIGNED` *(Phase 9.7.3)* | `assignCustomer`, `bulkAssignCustomers`, `reassignDeliveryStops` | `DELIVERY` | `HIGH` | In-App | `/employee/deliveries` | `assign:{assignmentKey}:add:{employeeUserId}` | Yes |
| `EMP_CUSTOMER_UNASSIGNED` *(Phase 9.7.3)* | `assignCustomer`, `bulkAssignCustomers`, `reassignDeliveryStops` | `DELIVERY` | `NORMAL` | In-App | `/employee/deliveries` | `assign:{assignmentKey}:rem:{employeeUserId}` | Yes |
| `EMP_CUSTOMER_CHANGE_APPLIED` *(Phase 9.7.3)* | `approveAndApplyCustomerMilkRequest` (assigned + active temp coverage) | `DELIVERY` | `HIGH` | In-App | `/employee/deliveries` | `req_app_emp:{requestId}:{employeeUserId}` | No if same-day active shift |
| `EMP_TEMP_ASSIGNMENT_CREATED` *(Phase 9.7.3)* | `createEmployeeLeaveWithCoverage`, `assignLeaveCoverage`, `updateTemporaryAssignment` | `DELIVERY` | `HIGH` | In-App | `/employee/deliveries` | `tmp_cov:{assignmentId}:{action}:{employeeUserId}` | Yes |
| `EMP_TEMP_ASSIGNMENT_CANCELLED` *(Phase 9.7.3)* | `cancelTemporaryAssignment`, replacement swap in `updateTemporaryAssignment` | `DELIVERY` | `NORMAL` | In-App | `/employee/deliveries` | `tmp_cov:{assignmentId}:cxl:{employeeUserId}` | Yes |
| `EMP_LEAVE_RECORDED` *(Phase 9.7.3)* | `createEmployeeLeaveWithCoverage`, `updateEmployeeLeave`, `cancelEmployeeLeave` | `SCHEDULE` | `NORMAL` | In-App | `/employee/profile` | `leave:{leaveId}:{action}:{employeeUserId}` | Yes |
| `EMP_SHIFT_START_REMINDER` | Scheduled morning/evening reminder (future) | `DELIVERY` | `NORMAL` | In-App | `/employee/deliveries` | `emp_shift_rem:{employeeUserId}:{dateIst}:{shift}` | Yes |
| `EMP_SHOP_HOLIDAY_SCHEDULED` *(Phase 9.7.3)* | `createShopHoliday`, `updateShopHoliday`, `cancelShopHoliday` | `SCHEDULE` | `NORMAL` | In-App | `/employee/deliveries` | `holiday:{holidayId}:{action}:emp:{employeeUserId}` | Yes |
| `EMP_PAYMENT_RECORDED_CONFIRM` | Employee payment collection posted (future) | `PAYMENT` | `LOW` | In-App | `/employee/profile` | `emp_pay_self:{paymentId}:{employeeUserId}` | Yes |
| `EMP_ACCOUNT_SECURITY_ALERT` | Password changed / access reset (future) | `SECURITY` | `HIGH` | In-App | `/employee/profile` | `sec_pw:{userId}:{tokenVersion}` | No |

---

## 4. Customer (`CUSTOMER`)

| Event Key | Trigger Source | Category | Priority | Channels | Safe Deep Link | Dedupe Key Pattern | Quiet Hours Respect |
|---|---|---|---|---|---|---|---|
| `CUST_REQUEST_SUBMITTED` | Customer submits request (future) | `REQUEST` | `LOW` | In-App | `/customer/my-milk` | `req_sub:{requestId}:cust:{customerId}` | Yes |
| `CUST_REQUEST_APPROVED` *(Phase 9.7.3)* | `approveAndApplyCustomerMilkRequest` (manual or auto-policy) | `REQUEST` | `HIGH` | In-App | `/customer/my-milk` | `req_app:{requestId}:cust:{customerId}` | No (immediate feedback) |
| `CUST_REQUEST_REJECTED` *(Phase 9.7.3)* | `rejectCustomerMilkRequest` | `REQUEST` | `HIGH` | In-App | `/customer/my-milk` | `req_rej:{requestId}:cust:{customerId}` | No (immediate feedback) |
| `CUST_DELIVERY_COMPLETED` *(Phase 9.7.3)* | `completeDeliveryStop`, `completeDeliveryItem`, `bulkCompleteDeliveries` (1 per stop/shift) | `DELIVERY` | `NORMAL` | In-App | `/customer/calendar` | `del_stop:{stopId}:done:cust:{customerId}` | Yes |
| `CUST_DELIVERY_NOT_DELIVERED` *(Phase 9.7.3)* | `completeDeliveryItem`, `markDeliveryItemNotDelivered`, `cancelDeliveryItem` (1 per stop/shift) | `DELIVERY` | `HIGH` | In-App | `/customer/calendar` | `del_stop:{stopId}:{miss|cxl}:cust:{customerId}` | No (same-day awareness) |
| `CUST_PICKUP_COLLECTED` *(Phase 9.7.3)* | `confirmPickupItem` (1 per pickup stop/shift) | `DELIVERY` | `NORMAL` | In-App | `/customer/calendar` | `pk_stop:{stopId}:done:cust:{customerId}` | Yes |
| `CUST_PICKUP_NOT_COLLECTED` *(Phase 9.7.3)* | `markPickupItemNotCollected`, `cancelPickupItem` (1 per pickup stop/shift) | `DELIVERY` | `HIGH` | In-App | `/customer/calendar` | `pk_stop:{stopId}:{miss|cxl}:cust:{customerId}` | No (same-day awareness) |
| `CUST_SHOP_HOLIDAY_NOTICE` *(Phase 9.7.3)* | `createShopHoliday`, `updateShopHoliday`, `cancelShopHoliday` | `SCHEDULE` | `NORMAL` | In-App | `/customer/calendar` | `holiday:{holidayId}:{action}:cust:{customerId}` | Yes |
| `CUST_PRODUCT_PRICE_CHANGED` *(Phase 9.7.3)* | `createProductPrice` (`STANDARD_RATE` active subscribers only) | `BILLING` | `NORMAL` | In-App | `/customer/my-milk` | `price_chg:{priceId}:cust:{customerId}` | Yes |
| `CUST_INVOICE_ISSUED` *(Phase 9.7.3)* | `generateCustomerInvoice`, bulk monthly billing | `BILLING` | `HIGH` | In-App | `/customer/bills` | `inv_post:{invoiceId}:cust:{customerId}` | Yes |
| `CUST_INVOICE_REISSUED` *(Phase 9.7.3)* | `reissueInvoice` | `BILLING` | `HIGH` | In-App | `/customer/bills` | `inv_reissue:{invoiceId}:cust:{customerId}` | Yes |
| `CUST_INVOICE_VOIDED` *(Phase 9.7.3)* | `voidInvoice` | `BILLING` | `HIGH` | In-App | `/customer/bills` | `inv_void:{invoiceId}:cust:{customerId}` | Yes |
| `CUST_PAYMENT_RECORDED` *(Phase 9.7.3)* | `recordCustomerPayment` | `PAYMENT` | `HIGH` | In-App | `/customer/bills` | `pay_rec:{paymentId}:cust:{customerId}` | Yes |
| `CUST_PAYMENT_REVERSED` *(Phase 9.7.3)* | `reverseCustomerPayment` | `PAYMENT` | `HIGH` | In-App | `/customer/bills` | `pay_rev:{paymentId}:cust:{customerId}` | Yes |
| `CUST_REFUND_RECORDED` *(Phase 9.7.3)* | `createCustomerRefund` | `PAYMENT` | `NORMAL` | In-App | `/customer/bills` | `ref_rec:{refundId}:cust:{customerId}` | Yes |
| `CUST_BILL_DUE_REMINDER` | Scheduled reminder (future) | `BILLING` | `NORMAL` | In-App | `/customer/bills` | `due_rem:{invoiceId}:{bucket}:{YYYY-MM-DD}` | Yes |
| `CUST_PORTAL_ACCESS_SECURITY` | Password changed (future) | `SECURITY` | `HIGH` | In-App | `/customer/profile` | `sec_pw:{customerId}:{portalTokenVersion}` | No |

---

## 5. Android Notification Channels (Planned for Phase 9.7.3)

| Channel ID | Name (localized) | Android Importance | Sound / Vibration | Mapped Categories |
|---|---|---|---|---|
| `dd_deliveries` | Deliveries & Shifts | `DEFAULT` | Standard | `DELIVERIES` |
| `dd_requests` | Milk Requests & Approvals | `HIGH` | Standard | `REQUESTS` |
| `dd_billing` | Bills & Payments | `HIGH` | Standard | `BILLING`, `PAYMENTS` |
| `dd_account` | Account & Subscription | `DEFAULT` | Subtle / Default | `SUBSCRIPTION`, `ACCOUNT`, `SYSTEM` |

---

## 6. Future Phase 9.7.1A Events (Contact Verification & Delivery Location — Not Implemented Yet)

| Event Key | Recipient | Category | Priority | Channels | Safe Deep Link | Privacy & Policy Rule |
|---|---|---|---|---|---|---|
| `CONTACT_VERIFICATION_REQUIRED` | Shop Owner / Employee / Customer | `ACCOUNT` | `NORMAL` | In-App | Role profile/settings page | Never includes OTP, token, email, or mobile number. Controlled rollout; no forced lockout of existing users. |
| `CONTACT_EMAIL_VERIFIED` | Shop Owner / Employee / Customer | `SECURITY` | `NORMAL` | In-App | Role profile/settings page | Always-on security notice confirming verification status change. |
| `CONTACT_MOBILE_CHANGED` | Shop Owner / Employee / Customer | `SECURITY` | `HIGH` | In-App | Role profile/settings page | Triggers reverification for contact changes; zero raw number/OTP in payload. |
| `OWNER_LOCATION_CHANGE_REVIEW` | Shop Owner | `REQUEST` | `HIGH` | In-App (+ Push later) | `/shop/customers/:customerId` | Sent when a customer location update exceeds the configurable approval distance **or** changes serviceability. Never embeds raw `lat`/`lng` coordinates in notification params. |
| `CUST_LOCATION_CHANGE_DECISION` | Customer | `ACCOUNT` | `HIGH` | In-App (+ Push later) | `/customer/profile` | Reports approved/rejected decision without exposing exact coordinates. |

### Recorded Future Design Decisions (from Phase 9.7.1A)
- **Six-digit OTP hashing**: All future six-digit OTPs **must use keyed HMAC hashing** (e.g., HMAC-SHA256 with a dedicated server-side secret key), never plain or unkeyed hashes, and must never be logged or placed in notification records.
- **Delivery location change approval**: The location-change approval distance threshold is **configurable** per deployment/shop policy, with **mandatory Shop Owner approval for any serviceability change** regardless of distance.

---

## 7. Explicit Non-Goals / Exclusions

- No **SMS / WhatsApp automated sending** in this notification layer (existing manual WhatsApp share/fallback remains untouched).
- No **marketing / promotional blast** push notifications (avoids Play Store spam policy friction and protects user trust).
- No **cross-shop broadcast** notifications for customers or employees.
- No **notification delivery blocking** of any financial, delivery, pickup, or approval mutation.
- No **Firebase, push/FCM, scheduled reminders, SMS, email verification, contact verification, or delivery location implementation** in Phase 9.7.3.

