# Expense Splitter

A simple web app for splitting shared expenses among a group and settling up with the minimum number of transactions.

## How to Run

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal (usually `http://localhost:5173`).

To run tests:

```bash
npm run test
```

## How to Use

1. **Add people** — enter each person's name and add them to the group. Names must be unique within the group.
2. **Log an expense** — enter a description, the total amount, who paid, and who the expense is split between (you can select any subset of the group, not just everyone). Choose a split type:
   - **Equal** — the amount is divided evenly among the selected participants
   - **Exact** — enter the exact amount owed by each selected participant
3. **Edit or delete an expense** — from the expense list, edit re-opens the form pre-filled with that expense's details; delete removes it (with a confirmation prompt). Balances are recalculated from scratch afterward.
4. **View balances** — the Balances view shows, per person, whether they're owed money or owe money overall.
5. **Settle up** — the Settle Up view shows the minimum number of payments needed to bring everyone's balance to zero (not a list of every pairwise debt).

## How Rounding Is Handled

Money amounts don't always divide evenly — e.g. Rs. 100 split 3 ways is Rs. 33.333... each. To make sure balances always reconcile exactly to the original amount (never off by a cent), the app uses the **largest remainder method**:

1. All amounts are stored and calculated in integer cents internally, never as floating-point rupees, to avoid rounding/precision errors from floating-point math.
2. Each person's raw share is calculated, then floored down to the nearest cent.
3. Whatever's left over after flooring (usually 1-2 cents) is handed out one cent at a time to the people whose raw share had the largest fractional remainder — i.e., whoever was closest to rounding up gets the extra cent first.
4. If multiple people are tied on their remainder (as happens in an equal split), the extra cent(s) go to the first person(s) in participant order.

This guarantees the split always sums exactly back to the original total, with the rounding "fairly" absorbed by whoever's share was closest to needing it.

## Walkthrough (Test Scenario)

To verify the app works correctly, run this scenario (from the project spec) after starting the app:

**People:** Alice, Bob, Carol, Dave

1. Alice pays Rs. 12,000, split equally among all 4 (Alice, Bob, Carol, Dave)
2. Carol pays Rs. 10,000, split by exact amount — Alice Rs. 3,333.33, Bob Rs. 3,333.33, Dave Rs. 3,333.34
3. Dave pays Rs. 6,000, split equally between Dave and Bob only

**What to check:**
- Final balances (Balances view) sum to approximately Rs. 0 (within a cent)
- Settle Up view shows a minimized set of transactions, not every pairwise debt
- No one is double-counted or missing from a split they should be part of

**Rounding check:** to see the largest-remainder rounding logic in action (the scenario above uses pre-computed exact amounts, so it doesn't exercise the rounding code), also try logging an equal split of Rs. 100 among 3 people — confirm the three shares sum exactly to Rs. 100.00, with the extra cent assigned to one person rather than the split failing to reconcile.

## Assumptions

Only one person contribute to an expense

## What's Incomplete

handling splits that don't add up 