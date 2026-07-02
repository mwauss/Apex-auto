# Security Specification: Apex Auto-Cycle Bot Firestore Security

## 1. Data Invariants
1. **User Ownership**: All collections are subcollections of a parent `users/{userId}` document. A user `uid` can only access, create, update, or delete records in their own `users/{uid}/...` path.
2. **Identity Integrity**: No user can update another user's profile, journals, logs, risk presets, or daily profits.
3. **Temporal Integrity**: All creations and updates of profiles, presets, journals, and profits must validate that their timestamps (`updatedAt`, `createdAt`) strictly match `request.time`.
4. **Finite Size Enforcements**: Every string parameter (e.g., email, status, description, preset names) must be guarded with strict `.size()` checks.
5. **No Blind Read Access**: No blanket lists are allowed on the root `users` collection. A user can only list or get records that reside in their authenticated user sub-tree.

---

## 2. The "Dirty Dozen" Malicious Payloads

### Payload 1: Unauthorized Profile Manipulation (Identity Spoofing)
- **Target Path**: `users/victim-uid`
- **Attempted Action**: Write profile data as `attacker-uid`.
- **Expected Result**: `PERMISSION_DENIED`

### Payload 2: Self-Promotion (Privilege Escalation)
- **Target Path**: `users/attacker-uid`
- **Payload**: `{ "uid": "attacker-uid", "email": "attacker@gmail.com", "role": "admin" }`
- **Expected Result**: `PERMISSION_DENIED`

### Payload 3: Spoofed Timestamp Creation (Temporal Breakage)
- **Target Path**: `users/attacker-uid/tradeJournals/j-spoof`
- **Payload**: `{ "id": "j-spoof", "timestamp": "12:00:00", "cycle": 1, "result": "GAIN", "stake": 10, "payout": 12.5, "ticksSurvived": 85, "profit": 2.5, "status": "Clean Run", "createdAt": "2020-01-01T00:00:00Z" }`
- **Expected Result**: `PERMISSION_DENIED` (CreatedAt must equal request.time)

### Payload 4: Invalid Format / Resource Poisoning (Size Abuse)
- **Target Path**: `users/attacker-uid/riskPresets/p-abuse`
- **Payload**: `{ "id": "p-abuse", "name": "A".repeat(1000), "stakeSizing": 1, "riskSizingPolicy": "flat", "dailyMaxDrawdownUSD": 50, "circuitBreakerStopLossUSD": 100, "sessionTargetGoalUSD": 50, "aiRiskGrowthEnabled": true, "aiSizingAggressiveLevel": "balanced" }`
- **Expected Result**: `PERMISSION_DENIED` (Name exceeds maximum size boundary)

### Payload 5: Orphaned Records Creation (Relational Breakage)
- **Target Path**: `users/attacker-uid/tradeJournals/j-orphan`
- **Payload**: `{ "id": "j-orphan", "timestamp": "12:00:00", "cycle": -10, "result": "GAIN", "stake": -100, "payout": -50, "ticksSurvived": -5, "profit": -150, "status": "Corrupted Status" }`
- **Expected Result**: `PERMISSION_DENIED` (Fails validation boundary conditions)

### Payload 6: Shadow Update Ghost Fields
- **Target Path**: `users/attacker-uid`
- **Payload**: Adding a `"ghost_field": "unauthorized"` field.
- **Expected Result**: `PERMISSION_DENIED` (hasOnly keys check)

### Payload 7: State Shortcutting / Outcome Tampering
- **Target Path**: `users/attacker-uid/tradeJournals/j-1`
- **Attempted Action**: Directly update the profit of a finished journal entry from -9.0 to +1000.00.
- **Expected Result**: `PERMISSION_DENIED` (terminal state locking)

### Payload 8: Immutable Field Alteration
- **Target Path**: `users/attacker-uid/riskPresets/p-1`
- **Attempted Action**: Alter the preset ID or user ID on an existing preset.
- **Expected Result**: `PERMISSION_DENIED`

### Payload 9: PII Blanket Read (Data Scraping)
- **Target Path**: `users` (list request)
- **Attempted Action**: Query all user email and profile records without specific authenticated uid filter.
- **Expected Result**: `PERMISSION_DENIED`

### Payload 10: Denial of Wallet Query
- **Target Path**: `users/victim-uid/tradeJournals` (list query)
- **Attempted Action**: Fetch journals belonging to victim while signed in as attacker.
- **Expected Result**: `PERMISSION_DENIED`

### Payload 11: Spoofed Email Verification Bypass
- **Target Path**: `users/attacker-uid` (create request)
- **Attempted Action**: Authenticate with unverified email token and request high premium configurations.
- **Expected Result**: `PERMISSION_DENIED`

### Payload 12: Invalid Value Poisoning Type
- **Target Path**: `users/attacker-uid/riskPresets/p-1`
- **Payload**: `{ "stakeSizing": "ONE MILLION DOLLARS" }`
- **Expected Result**: `PERMISSION_DENIED` (type constraint mismatch)

---

## 3. The Test Suite (`firestore.rules.test.ts`)
```typescript
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

describe('Firestore Security Rules', () => {
  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'avian-splicer-v71nt',
      firestore: {
        host: 'localhost',
        port: 8080,
      },
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  it('Payload 1: Attacker cannot write victim profile', async () => {
    const attackerContext = testEnv.authenticatedContext('attacker-uid', { email: 'attacker@gmail.com', email_verified: true });
    const db = attackerContext.firestore();
    const victimDoc = doc(db, 'users/victim-uid');
    await assertFails(setDoc(victimDoc, { uid: 'victim-uid', email: 'victim@gmail.com' }));
  });

  it('Payload 2: User cannot elevate role directly', async () => {
    const userContext = testEnv.authenticatedContext('user-uid', { email: 'user@gmail.com', email_verified: true });
    const db = userContext.firestore();
    const myDoc = doc(db, 'users/user-uid');
    await assertFails(setDoc(myDoc, { uid: 'user-uid', email: 'user@gmail.com', role: 'admin' }));
  });
});
```
